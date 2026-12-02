'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function jlQuoteFollowup(q,'),end=html.indexOf('let dashboardQuoteCheckAt=',start);
const ctx=vm.createContext({});vm.runInContext(html.slice(start,end)+'\nthis.follow=jlQuoteFollowup;',ctx);
const now=Date.parse('2026-11-30T12:00:00Z');
const q=(status,content)=>({status,content});
test('pending after three days',()=>{assert.equal(ctx.follow(q('sent',{sentAt:'2026-11-27T12:00:00Z'}),now).due,true)});
test('recent follow-up resets age',()=>{const f=ctx.follow(q('sent',{sentAt:'2026-11-20T12:00:00Z',lastFollowupAt:'2026-11-29T12:00:00Z'}),now);assert.equal(f.days,1);assert.equal(f.due,false)});
test('approved and other statuses never due',()=>{for(const status of ['draft','converted','declined','expired'])assert.equal(ctx.follow(q(status,{sentAt:'2026-11-20'}),now).due,false);assert.equal(ctx.follow(q('sent',{sentAt:'2026-11-20',approvalConfirmedAt:'yes'}),now).due,false)});
test('legacy unknown date not fabricated',()=>{assert.equal(ctx.follow(q('sent',{}),now).days,null)});
test('old follow-up before resend ignored',()=>{const f=ctx.follow(q('sent',{sentAt:'2026-11-29',lastFollowupAt:'2026-11-20'}),now);assert.equal(f.last,null);assert.equal(f.due,false)});
test('follow-up uses guarded workflow and stays internal',()=>{assert.ok(html.includes('saveQuoteWorkflowChanges({lastFollowupAt:new Date().toISOString()})'));assert.ok(html.includes('.s08-client-mode #jlQuoteFollowupPanel{display:none!important}'));assert.match(html,/@media print\{#jlQuoteFollowupPanel(?:,#[\w-]+)*\{display:none!important\}\}/);});

test('print clone explicitly removes internal follow-up before serialization',()=>{
 const start=html.indexOf('get("s08ViewPrint")?.addEventListener("click"');
 const end=html.indexOf('const noScripts=copy.outerHTML;',start);
 assert.ok(start>=0&&end>start);
 assert.ok(html.slice(start,end).includes('copy.querySelector("#jlQuoteFollowupPanel")?.remove()'));
 assert.ok(html.includes('id="jlQuoteFollowupPanel" class="s08-garage-only"'));
});
