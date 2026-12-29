/* Helper of the tests of beta 7.85's roles (settings prompt of 29 Dec 2026, parts 3 and 4): the real sheet script v2.43.13 on its stand-ins, a made-up owner with two admins and three vendors, and phones in each state. Every name, number and address is made up. */
'use strict';
const path = require('node:path'), crypto = require('node:crypto'), H = require('../tpl-admin.cjs'), R = require('./_app.cjs'), { subtle } = crypto.webcrypto;
const GS = path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.13.gs'), GS_OLD = path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.12.gs'), SITE = 'https://example.test/g/';
const OWN = 'DEMO OWNER', A = 'DEMO VENDOR A', B = 'DEMO VENDOR B', C = 'DEMO VENDOR C', b64u = (u) => Buffer.from(u).toString('base64url');
const P = (name, email, company) => ({ name, mobile: '09170000001', email, company, regions: ['MIN'], terrs: ['T1'] }), ANA = P('Ana Demo', 'ana@demo-owner.example', OWN), CARA = P('Cara Demo', 'cara@demo-owner.example', OWN), MARIA = P('Maria Demo', 'maria@demo-a.example', A), JUAN = P('Juan Demo', 'juan@demo-a.example', A), JOE = P('Joe Demo', 'joe@demo-b.example', B);
/** The sheet and the owner's signed list: { S (H.sheet), team, post(body), key(company), code(email), advance(s) }. o.gs: another script; o.pol: more rules in the list. */
async function world(o) {
  o = o || {}; require('./v243/e2e/sheet_env.js').resetWorld(); const S = H.sheet(o.gs || GS), gs = S.gs, W = S.world; S.tab('Companies').getRange(1, 1, 5, 2).setValues([['Company', 'Authorization'], [OWN, 'ADMIN'], [A, 'USER'], [B, 'USER'], [C, 'USER']]);
  S.tab('Tasks').getRange(2, 1, 4, 9).setValues([['T1', 'SITE A', 'Survey', '', A, '', A, 'Active', ''], ['T2', 'SITE B', 'Survey', '', B, '', B, 'Active', ''], ['T3', 'SITE C', 'Survey', '', C, '', C, 'Active', ''], ['T4', 'SITE X', 'Survey', '', '', '', '', 'Active', '']]);
  S.tab('Admin users').getRange(2, 1, 2, 5).setValues([[ANA.email, ANA.name, 'E-1', ANA.mobile, 'PAT/FAT inspector, As-Plan approver'], [CARA.email, CARA.name, 'E-2', CARA.mobile, '']]); gs.makeCompanyKeys(); W.quota = 1000;
  const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), pub = b64u(await subtle.exportKey('raw', kp.publicKey)), body = JSON.stringify({ t: 'polecam-team', v: 3, id: 'demolist000001', name: 'DEMO OWNER list', rev: 1, at: '2026-12-29T08:00:00.000Z', admins: [], key: pub, keyEnc: { apart: true, salt: 'demosalt', iv: 'demoiv', data: 'demo' }, co: [OWN, A, B, C], src: { url: S.url, key: gs.settings_()['Read key'] }, pol: { owner: OWN, ...(o.pol || {}) } });
  const s = b64u(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, Buffer.from(body, 'utf8'))), post = (b) => S.env.post(gs, b), list = `PCT0:${b64u(Buffer.from(JSON.stringify({ b: body, s, k: -1 }), 'utf8'))}`; post({ key: gs.settings_()['Admin key'], action: 'setList', list, id: 'demolist000001', rev: 1 });
  const key = (n) => gs.companyKeys_()[gs.normCo_(n)].key, code = (m) => { const x = W.mail.filter((y) => y.to === m && /code \d{6}/.test(y.subject)).pop(); return x ? /code (\d{6})/.exec(x.subject)[1] : ''; };
  return { S, gs, W, team: { ...JSON.parse(body), b: body, s, k: -1 }, post, key, code, advance: (n) => S.env.advance(n), jwk: await subtle.exportKey('jwk', kp.privateKey), pub, list };
}
const base = { sampleDone: true, saveCheck: false, project: '', projects: [], drawMapKind: 'off' };
const inList = (w) => ({ team: w.team, sheetListAt: { url: w.S.url, id: w.team.id, rev: 1 } });
/** What a confirmed admin's phone keeps. */
function adminState(w, u) { w.advance(601); w.post({ action: 'adminCode', key: w.team.src.key, email: u.email }); const r = w.post({ action: 'adminPass', key: w.team.src.key, email: u.email, code: w.code(u.email), device: 'Phone' }); if (!r.ok) throw new Error(JSON.stringify(r)); return { ...base, ...inList(w), user: u, companyKey: w.key(OWN), keyCompany: OWN, admPass: { src: w.S.url, e: u.email, pass: r.pass, phone: r.phone, n: u.name, at: '' }, adminMe: { e: u.email, tok: '', src: w.S.url, at: '', n: u.name, i: 'E-1', m: u.mobile, j: '', jobs: [] } }; }
/** What an admin's phone keeps that has not confirmed (or a vendor's phone with the company key alone). */
const keyState = (w, u) => ({ ...base, ...inList(w), user: u, companyKey: w.key(u.company), keyCompany: u.company });
/** Someone joins with a link of this kind made by the admin ad (or the coordinator co: its state): what their phone keeps. */
function joinState(w, u, kind, by) {
  const who = by.admPass ? { aem: by.admPass.e, pass: by.admPass.pass } : { ckey: by.companyKey, email: by.user.email, tok: by.teamMe.tok }, i = w.post({ action: 'invite2', kind, company: u.company, for: u.email, ...who }); if (!i.ok) throw new Error(JSON.stringify(i)); w.advance(601);
  const s = w.post({ action: 'joinStart', code: i.code, name: u.name, mobile: u.mobile, email: u.email, company: u.company }), r = w.post({ action: 'joinDone', code: i.code, email: u.email, digits: w.code(u.email), device: 'Phone' }); if (!r.ok) throw new Error(JSON.stringify([s, r]));
  return { ...keyState(w, u), companyKey: r.key, teamMe: { e: u.email, tok: r.tok, src: w.S.url, at: '' }, teamSnap: { me: r.me, coordinators: [], myTeams: [], members: [], asking: [], src: w.S.url, e: u.email, at: '2026-01-01T00:00:00.000Z' } };
}
/** A phone (o.desk: a computer) with this state, the sheet and the website behind it, its first read done. */
async function phone(env, w, state, o) {
  o = o || {}; const p = await H.open(env.browser, env.base, { state: state || base, sheet: w.S, desk: o.desk, records: o.records }); await p.page.evaluate((s) => { window.POLECAM_SITE = s; window.__shared = []; navigator.share = (x) => { window.__shared.push(x); return Promise.resolve(); }; }, SITE); if (o.size) await p.page.setViewportSize(o.size);
  if (state && state.team && !o.noread) { await p.page.evaluate(() => window.__polecam.cloudSync(true)).catch(() => {}); await p.page.waitForTimeout(500); } return p;
}
const settings = async (page) => { await H.closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(500); };
const asked = (page) => page.evaluate(() => { const v = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; }; return v('pinBox') ? { box: 'pin', t: document.getElementById('pinTitle').textContent, x: document.getElementById('pinText').textContent, later: !document.getElementById('pinLater').hidden } : v('promptBox') ? { box: 'prompt', t: document.getElementById('promptTitle').textContent, x: document.getElementById('promptText').textContent } : v('askBox') ? { box: 'ask', t: document.getElementById('askTitle').textContent, x: document.getElementById('askText').textContent, b: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) } : null; });
/** Waits for a question; the box as it is. */
async function wait(page, s) { for (let i = 0; i < (s || 15) * 10; i++) { const a = await asked(page); if (a && await page.evaluate(() => document.getElementById('busy').hidden)) return a; await page.waitForTimeout(100); } throw new Error('no question'); }
async function press(page, label) { await page.evaluate((l) => { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent.trim() === l); if (!b) throw new Error(`no button ${l}: ${document.getElementById('askBox').textContent}`); b.click(); }, label); await page.waitForTimeout(250); }
async function type(page, v) { const a = await wait(page); if (a.box === 'pin') { await page.fill('#pinInput', v); await page.evaluate(() => document.getElementById('pinYes').click()); } else { await page.fill('#promptInput', v); await page.evaluate(() => document.querySelector('#promptBox .primary').click()); } await page.waitForTimeout(250); return a; }
const calm = async (page) => { for (let i = 0; i < 100; i++) { if (await page.evaluate(() => document.getElementById('busy').hidden)) break; await page.waitForTimeout(100); } await page.waitForTimeout(250); };
/** The chips of a group; tap one by its words. */
const chips = (page, id) => page.evaluate((i) => [...document.querySelectorAll(`#${i} .chip`)].filter((b) => b.getClientRects().length).map((b) => b.textContent), id);
const tap = async (page, id, words) => { await page.evaluate(([i, w]) => { const b = [...document.querySelectorAll(`#${i} .chip, #${i} button`)].find((x) => x.textContent.trim() === w); if (!b) throw new Error(`no ${w} in ${i}`); b.click(); }, [id, words]); await page.waitForTimeout(250); };
const text = (page, id) => page.evaluate((i) => { const e = document.getElementById(i); return e && e.getClientRects().length ? e.innerText.trim() : ''; }, id);
module.exports = { H, R, world, phone, adminState, keyState, joinState, settings, wait, press, type, calm, chips, tap, text, asked, GS, GS_OLD, OWN, A, B, C, ANA, CARA, MARIA, JUAN, JOE, base };
