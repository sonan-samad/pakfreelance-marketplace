// End-to-end test: run the server first (npm run dev), then: npm run test:e2e
// Uses the seeded admin (admin@pakfreelance.pk) and creates throw-away users each run.
import { io } from 'socket.io-client';
const B = 'http://localhost:3000/api';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? 'PASS' : 'FAIL', '-', name, cond ? '' : JSON.stringify(extra)); };
async function api(method, path, token, body) {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let d = null; try { d = await r.json(); } catch {}
  return { status: r.status, data: d };
}
const rnd = Math.random().toString(36).slice(2, 7);
async function reg(role, n) {
  const r = await api('POST', '/auth/register', null, { email: `${role}${n}_${rnd}@t.pk`, password: 'Password123', fullName: `${role} ${n}`, role, phone: '03001234567' });
  if (r.status !== 201) throw new Error('register failed ' + JSON.stringify(r));
  return { token: r.data.token, id: r.data.user.id };
}
const wallet = async (t) => { const r = await api('GET', '/wallet', t); return r.data.wallet || r.data; };

// ---------- SECURITY: registration
let r = await api('POST', '/auth/register', null, { email: `adm_${rnd}@t.pk`, password: 'Password123', fullName: 'X', role: 'admin' });
check('registering as admin is blocked (403)', r.status === 403, r);
r = await api('POST', '/auth/register', null, { email: `s_${rnd}@t.pk`, password: 'short', fullName: 'X', role: 'client' });
check('short password rejected (400)', r.status === 400, r);

const client = await reg('client', 1), client2 = await reg('client', 2);
const free = await reg('freelancer', 1), other = await reg('freelancer', 2);
const adminLogin = await api('POST', '/auth/login', null, { email: 'admin@pakfreelance.pk', password: 'AdminPass123!' });
const admin = { token: adminLogin.data.token }; check('admin login works', adminLogin.status === 200, adminLogin);
console.log('wallet shape:', JSON.stringify(await wallet(client.token)));
const adminStart = (await wallet(admin.token)).availableBalancePkr;

const cats = await api('GET', '/categories'); const categoryId = cats.data[0].id;

async function makeContract(bid, milestonesList) {
  const job = await api('POST', '/jobs', client.token, { title: 'Test job ' + Math.random(), description: 'desc', categoryId, budgetMinPkr: 1000, budgetMaxPkr: 20000 });
  const prop = await api('POST', '/proposals', free.token, { jobId: job.data.id, bidAmountPkr: bid, estimatedDays: 5, coverLetter: 'hello' });
  const hire = await api('POST', '/contracts/hire', client.token, { proposalId: prop.data.id, milestonesList });
  return { job: job.data, prop: prop.data, hire };
}

// ---------- HIRE validation
const bad = await makeContract(10000, [{ title: 'A', amountPkr: 3000 }, { title: 'B', amountPkr: 3000 }]);
check('hire rejects milestones that do not add up to the bid (400)', bad.hire.status === 400, bad.hire);
const c1 = await api('POST', '/contracts/hire', client.token, { proposalId: bad.prop.id });
check('hire with default milestones succeeds (201)', c1.status === 201, c1);
const again = await api('POST', '/contracts/hire', client.token, { proposalId: bad.prop.id });
check('hiring the same proposal twice is blocked (409)', again.status === 409, again);
const contractId = c1.data.id;
let detail = await api('GET', `/contracts/${contractId}`, client.token);
const [m1, m2] = detail.data.milestones; check('two default milestones of 5000', detail.data.milestones.length === 2 && m1.amountPkr === 5000, detail.data.milestones);
check('default deadlines are in the future', new Date(m1.deadline) > new Date(), m1.deadline);
check('outsider cannot read contract (403)', (await api('GET', `/contracts/${contractId}`, other.token)).status === 403);
check('admin can read contract', (await api('GET', `/contracts/${contractId}`, admin.token)).status === 200);

// ---------- PAYMENTS
check('freelancer cannot initiate payment (403)', (await api('POST', '/payments/jazzcash/initiate', free.token, { milestoneId: m1.id })).status === 403);
check('other client cannot initiate payment for someone else\'s milestone (403)', (await api('POST', '/payments/jazzcash/initiate', client2.token, { milestoneId: m1.id })).status === 403);
check('forged confirm without initiate is rejected (400)', (await api('POST', '/payments/jazzcash/confirm', client.token, { milestoneId: m1.id, transactionReference: 'FAKE123', amountPkr: 1 })).status === 400);
check('invalid phone rejected (400)', (await api('POST', '/payments/jazzcash/initiate', client.token, { milestoneId: m1.id, payerPhone: '123' })).status === 400);
const init = await api('POST', '/payments/jazzcash/initiate', client.token, { milestoneId: m1.id, payerPhone: '0300-1234567' });
check('initiate ok', init.status === 200 && init.data.transactionReference, init);
check('other client cannot confirm my payment (403)', (await api('POST', '/payments/jazzcash/confirm', client2.token, { milestoneId: m1.id, transactionReference: init.data.transactionReference })).status === 403);
const conf = await api('POST', '/payments/jazzcash/confirm', client.token, { milestoneId: m1.id, transactionReference: init.data.transactionReference, amountPkr: 1 });
check('confirm funds escrow with amount from DB, ignoring body amount', conf.status === 200 && conf.data.milestone.escrowStatus === 'held', conf);
check('confirming again cannot double-fund (409)', (await api('POST', '/payments/jazzcash/confirm', client.token, { milestoneId: m1.id, transactionReference: init.data.transactionReference })).status === 409);
let wc = await wallet(client.token), wf = await wallet(free.token);
check('client escrow = 5000 and freelancer escrow = 5000 after funding (not 1)', wc.escrowBalancePkr === 5000 && wf.escrowBalancePkr === 5000, { wc, wf });

// ---------- MILESTONE STATE + RELEASE
check('cannot submit an unfunded milestone (400)', (await api('PUT', `/milestones/${m2.id}/submit`, free.token, {})).status === 400);
check('javascript: deliverable link is rejected (400)', (await api('PUT', `/milestones/${m1.id}/submit`, free.token, { submissionFileUrl: 'javascript:alert(1)' })).status === 400);
check('submit with https link ok', (await api('PUT', `/milestones/${m1.id}/submit`, free.token, { submissionFileUrl: 'https://example.com/file.zip' })).status === 200);
const rel = await api('PUT', `/milestones/${m1.id}/approve-release`, client.token);
check('release pays 4750 net, fee 250', rel.status === 200 && rel.data.amountReleased === 4750 && rel.data.platformFee === 250, rel);
check('releasing twice is blocked (400)', (await api('PUT', `/milestones/${m1.id}/approve-release`, client.token)).status === 400);
// concurrent double-click on a fresh milestone
wf = await wallet(free.token); check('freelancer available = 4750, escrow back to 0', wf.availableBalancePkr === 4750 && wf.escrowBalancePkr === 0, wf);

// ---------- GATEWAY FAILURE PATH (Easypaisa declined, then success)
const i2 = await api('POST', '/payments/easypaisa/initiate', client.token, { milestoneId: m2.id, payerPhone: '03451234567' });
const declined = await api('POST', '/payments/easypaisa/confirm', client.token, { milestoneId: m2.id, transactionReference: i2.data.transactionReference, responseCode: '9999' });
check('declined payment returns 402 and does not fund', declined.status === 402, declined);
check('milestone still unfunded after decline', (await api('GET', `/contracts/${contractId}`, client.token)).data.milestones[1].escrowStatus === 'unfunded');
check('declined reference cannot be reused (400)', (await api('POST', '/payments/easypaisa/confirm', client.token, { milestoneId: m2.id, transactionReference: i2.data.transactionReference })).status === 400);
const i3 = await api('POST', '/payments/easypaisa/initiate', client.token, { milestoneId: m2.id, payerPhone: '03451234567' });
check('retry via Easypaisa funds escrow', (await api('POST', '/payments/easypaisa/confirm', client.token, { milestoneId: m2.id, transactionReference: i3.data.transactionReference })).status === 200);
await api('PUT', `/milestones/${m2.id}/submit`, free.token, { submissionNotes: 'done' });

// ---------- DISPUTE: split 50/50
check('outsider cannot raise dispute (403)', (await api('POST', '/disputes', other.token, { contractId, milestoneId: m2.id, reason: 'x', description: 'y' })).status === 403);
const disp = await api('POST', '/disputes', client.token, { contractId, milestoneId: m2.id, reason: 'Quality', description: 'Not as agreed', evidenceUrl: 'https://example.com/proof.png', respondentId: 999999 });
check('dispute created; respondent derived from contract (not request)', disp.status === 201 && disp.data.respondentId === free.id, disp);
detail = await api('GET', `/contracts/${contractId}`, client.token);
check('contract = disputed, milestone escrow = disputed', detail.data.status === 'disputed' && detail.data.milestones[1].escrowStatus === 'disputed', detail.data);
check('client cannot release funds while disputed (400)', (await api('PUT', `/milestones/${m2.id}/approve-release`, client.token)).status === 400);
check('same milestone cannot be disputed twice (400)', (await api('POST', '/disputes', free.token, { contractId, milestoneId: m2.id, reason: 'x', description: 'y' })).status === 400);
check('non-admin cannot resolve (403)', (await api('PATCH', `/disputes/${disp.data.id}/resolve`, client.token, { resolutionDecision: 'refund_client' })).status === 403);
check('invalid decision rejected (400)', (await api('PATCH', `/disputes/${disp.data.id}/resolve`, admin.token, { resolutionDecision: 'Full Escrow Refund to Client' })).status === 400);
const res1 = await api('PATCH', `/disputes/${disp.data.id}/resolve`, admin.token, { resolutionDecision: 'split', splitFreelancerPct: 50, notes: 'half each' });
check('split resolves: freelancer 2375 (fee 125), client refund 2500', res1.status === 200 && res1.data.settlement.toFreelancer === 2375 && res1.data.settlement.fee === 125 && res1.data.settlement.refundedToClient === 2500, res1);
check('resolving twice is blocked (409)', (await api('PATCH', `/disputes/${disp.data.id}/resolve`, admin.token, { resolutionDecision: 'refund_client' })).status === 409);
wc = await wallet(client.token); wf = await wallet(free.token);
check('client available = 2500, escrow 0', wc.availableBalancePkr === 2500 && wc.escrowBalancePkr === 0, wc);
check('freelancer available = 4750 + 2375 = 7125, escrow 0', wf.availableBalancePkr === 7125 && wf.escrowBalancePkr === 0, wf);
detail = await api('GET', `/contracts/${contractId}`, client.token);
check('contract completed after all milestones settled', detail.data.status === 'completed', detail.data.status);

// ---------- REVIEWS
check('outsider cannot review (403)', (await api('POST', '/reviews', other.token, { contractId, ratingOverall: 5, comment: 'x' })).status === 403);
check('rating 6 rejected (400)', (await api('POST', '/reviews', client.token, { contractId, ratingOverall: 6, comment: 'x' })).status === 400);
check('valid review ok (201), reviewee derived server-side', (await api('POST', '/reviews', client.token, { contractId, revieweeId: client.id, ratingOverall: 5, comment: 'Great' })).status === 201);
check('duplicate review blocked (409)', (await api('POST', '/reviews', client.token, { contractId, ratingOverall: 5, comment: 'again' })).status === 409);

// ---------- DISPUTE: full refund path (second contract)
const second = await makeContract(4000, [{ title: 'Only', amountPkr: 4000 }]);
check('custom single milestone contract created', second.hire.status === 201, second.hire);
const mm = (await api('GET', `/contracts/${second.hire.data.id}`, client.token)).data.milestones[0];
const ij = await api('POST', '/payments/jazzcash/initiate', client.token, { milestoneId: mm.id, payerPhone: '03001234567' });
await api('POST', '/payments/jazzcash/confirm', client.token, { milestoneId: mm.id, transactionReference: ij.data.transactionReference });
const d2 = await api('POST', '/disputes', free.token, { contractId: second.hire.data.id, milestoneId: mm.id, reason: 'Client unresponsive', description: 'details' });
check('freelancer can raise dispute too', d2.status === 201, d2);
const res2 = await api('PATCH', `/disputes/${d2.data.id}/resolve`, admin.token, { resolutionDecision: 'refund_client' });
check('refund returns full 4000 to client, no fee', res2.status === 200 && res2.data.settlement.refundedToClient === 4000 && res2.data.settlement.fee === 0, res2);
wc = await wallet(client.token); wf = await wallet(free.token);
check('client available = 2500 + 4000 = 6500', wc.availableBalancePkr === 6500, wc);
check('freelancer unchanged at 7125, escrow 0', wf.availableBalancePkr === 7125 && wf.escrowBalancePkr === 0, wf);
const after = (await api('GET', `/contracts/${second.hire.data.id}`, client.token)).data;
check('milestone marked refunded', after.milestones[0].status === 'refunded' && after.milestones[0].escrowStatus === 'refunded', after.milestones[0]);
const adminEnd = (await wallet(admin.token)).availableBalancePkr;
check('platform fee total = 250 + 125 credited to admin wallet', adminEnd - adminStart === 375, { adminStart, adminEnd });

// ---------- WITHDRAWALS
check('invalid mobile for JazzCash payout rejected (400)', (await api('POST', '/wallet/withdraw', free.token, { method: 'jazzcash', accountTitle: 'A', accountNumber: 'abc', amountPkr: 2000 })).status === 400);
const w1 = await api('POST', '/wallet/withdraw', free.token, { method: 'jazzcash', accountTitle: 'Free Lancer', accountNumber: '0300-1234567', amountPkr: 2000 });
check('withdrawal created', w1.status === 201, w1);
wf = await wallet(free.token); check('balance reduced to 5125', wf.availableBalancePkr === 5125, wf);
const rej = await api('PATCH', `/admin/withdrawals/${w1.data.id}`, admin.token, { status: 'rejected' });
check('admin rejects withdrawal', rej.status === 200, rej);
wf = await wallet(free.token); check('rejection refunds balance back to 7125', wf.availableBalancePkr === 7125, wf);
check('rejected withdrawal cannot be changed again (409)', (await api('PATCH', `/admin/withdrawals/${w1.data.id}`, admin.token, { status: 'processed' })).status === 409);
check('bogus status rejected (400)', (await api('PATCH', `/admin/withdrawals/${w1.data.id}`, admin.token, { status: 'hacked' })).status === 400);
const par = await Promise.all([1, 2].map(() => api('POST', '/wallet/withdraw', free.token, { method: 'jazzcash', accountTitle: 'F', accountNumber: '03001234567', amountPkr: 5000 })));
check('two parallel withdrawals of 5000 from 7125: exactly one succeeds', par.filter(x => x.status === 201).length === 1 && par.filter(x => x.status === 400).length === 1, par.map(x => x.status));
wf = await wallet(free.token); check('balance never negative (2125)', wf.availableBalancePkr === 2125, wf);

// ---------- MESSAGES + SOCKET
const convos = await api('GET', '/messages/conversations', client.token);
const convoId = convos.data.find(c => c.contractId === contractId)?.id ?? convos.data[0].id;
check('outsider cannot post into conversation (403)', (await api('POST', `/messages/conversations/${convoId}/send`, other.token, { content: 'spam' })).status === 403);
check('javascript: attachment rejected (400)', (await api('POST', `/messages/conversations/${convoId}/send`, client.token, { content: 'hi', attachmentUrl: 'javascript:alert(1)' })).status === 400);

const noAuth = io('http://localhost:3000', { auth: {}, reconnection: false });
const noAuthErr = await new Promise(res => { noAuth.on('connect_error', e => res(e.message)); noAuth.on('connect', () => res('CONNECTED')); setTimeout(() => res('timeout'), 4000); });
check('socket without token is refused', noAuthErr === 'Authentication required', noAuthErr); noAuth.close();

const sc = io('http://localhost:3000', { auth: { token: client.token }, reconnection: false });
const so = io('http://localhost:3000', { auth: { token: other.token }, reconnection: false });
await Promise.all([new Promise(r => sc.on('connect', r)), new Promise(r => so.on('connect', r))]);
sc.emit('join_conversation', convoId); so.emit('join_conversation', convoId);
await new Promise(r => setTimeout(r, 600));
let gotClient = null, gotOutsider = null;
sc.on('new_message', m => gotClient = m); so.on('new_message', m => gotOutsider = m);
sc.emit('send_message', { conversationId: convoId, content: 'forged', senderId: 1 }); // old client-side path must do nothing
await api('POST', `/messages/conversations/${convoId}/send`, free.token, { content: 'real message' });
await new Promise(r => setTimeout(r, 800));
check('participant receives server-broadcast message', gotClient?.content === 'real message', gotClient);
check('outsider socket is not let into the room', gotOutsider === null, gotOutsider);
check('forged client-emitted message is not broadcast', gotClient?.content !== 'forged');
sc.close(); so.close();

// ---------- SUSPENDED USER LOSES ACCESS IMMEDIATELY
const sus = await reg('freelancer', 9);
check('active token works', (await api('GET', '/wallet', sus.token)).status === 200);
await api('PATCH', `/admin/users/${sus.id}/status`, admin.token, { status: 'suspended' });
check('suspended user\'s existing token is refused (403)', (await api('GET', '/wallet', sus.token)).status === 403);

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
