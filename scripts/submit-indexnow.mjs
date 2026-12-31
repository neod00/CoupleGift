#!/usr/bin/env node
/**
 * IndexNow 제출 스크립트 (Bing·Naver 등 IndexNow 참여 검색엔진에 URL 변경 알림)
 *
 * 키 파일: public/<32자리 hex>.txt — 파일 이름이 키이고, 내용도 같은 키다.
 *   배포되면 https://couplegift.netlify.app/<key>.txt 로 200 응답해야 한다.
 *   (IndexNow 는 이 파일이 실제로 열리는지로 도메인 소유를 확인한다)
 *
 * 사용법 (배포 후에만 동작한다 — 키 파일이 라이브에서 200 이어야 함):
 *   node scripts/submit-indexnow.mjs              # sitemap.xml 의 전체 URL 제출
 *   node scripts/submit-indexnow.mjs --dry-run    # 제출 없이 URL 개수·키 확인만
 *   node scripts/submit-indexnow.mjs --urls urls.txt   # 파일의 URL(한 줄에 하나)만 제출
 *
 * 빌드/배포 파이프라인에는 연결하지 않는다(사람이 필요할 때만 실행).
 */
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://couplegift.netlify.app';
const HOST = 'couplegift.netlify.app';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const KEY_FILE_RE = /^[a-f0-9]{32}\.txt$/;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const urlsArgIndex = args.indexOf('--urls');
const urlsFile = urlsArgIndex >= 0 ? args[urlsArgIndex + 1] : null;

function fail(message) {
    console.error(`✗ ${message}`);
    process.exit(1);
}

// 1) public/ 에서 키 파일 찾기
const publicDir = path.resolve(process.cwd(), 'public');
const keyFile = fs.readdirSync(publicDir).find((name) => KEY_FILE_RE.test(name));
if (!keyFile) fail('public/ 에서 IndexNow 키 파일(<32자리 hex>.txt)을 찾을 수 없습니다.');
const key = keyFile.replace(/\.txt$/, '');
if (fs.readFileSync(path.join(publicDir, keyFile), 'utf8').trim() !== key) {
    fail(`${keyFile} 내용이 파일 이름(키)과 다릅니다.`);
}
const keyLocation = `${SITE}/${key}.txt`;
console.log(`키: ${key}`);
console.log(`키 위치: ${keyLocation}`);

// 2) URL 모으기 (기본: sitemap.xml)
async function collectUrls() {
    if (urlsFile) {
        const list = fs
            .readFileSync(path.resolve(process.cwd(), urlsFile), 'utf8')
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.startsWith('http'));
        return [...new Set(list)];
    }
    const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'User-Agent': 'couplegift-indexnow-submit/1.0' } });
    if (!res.ok) fail(`sitemap.xml 을 읽을 수 없습니다: HTTP ${res.status}`);
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    return [...new Set(locs)];
}

const urls = await collectUrls();
if (urls.length === 0) fail('제출할 URL 이 없습니다.');
console.log(`URL ${urls.length}개 (예: ${urls[0]})`);

if (dryRun) {
    console.log('--dry-run: 실제 제출은 하지 않았습니다.');
    process.exit(0);
}

// 3) 키 파일이 라이브에서 열리는지 먼저 확인 (배포 전 제출 방지)
const keyRes = await fetch(keyLocation, { headers: { 'User-Agent': 'couplegift-indexnow-submit/1.0' } });
const keyBody = keyRes.ok ? (await keyRes.text()).trim() : '';
if (!keyRes.ok || keyBody !== key) {
    fail(`키 파일이 라이브에서 확인되지 않습니다(${keyLocation} → HTTP ${keyRes.status}). 배포 후에 다시 실행하세요.`);
}

// 4) 제출
const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation, urlList: urls }),
});
console.log(`IndexNow 응답: HTTP ${res.status} ${res.statusText}`);
if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(body.slice(0, 500));
    process.exit(1);
}
console.log('완료: IndexNow 에 URL 목록을 제출했습니다.');
