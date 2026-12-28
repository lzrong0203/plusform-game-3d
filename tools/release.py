#!/usr/bin/env python3
"""3D 版的上線腳本。照 2D 版 tools/release.py 的做法：一步一步跑，沒過就停，下一步只認上一步過了的同一個 commit。

  check vX.Y.Z   dev 乾淨、版號對、tag 沒用過 → 型別檢查＋打包、單元測試 → 開預覽，拿打包好的檔跑自動試玩（十種玩法）、存檔、斷線、手機冒煙測試
  ship  vX.Y.Z   check 過的就是現在這個 commit → main 快轉到它、打 tag、一次推上去（gh 帳號 lzrong0203，送完切回）→ 跟 GitHub 對過
  live  vX.Y.Z   等 GitHub Pages 部署 → 線上版號對上 → 對線上網址跑手機冒煙測試
main 永遠等於某個檢查過的 dev commit，不另外做合併。紀錄：~/Projects/plusform-game-media/release3d/<版>/
整輪約一分鐘，跟單項試玩一樣不排負載關卡，只把優先權降低。最後一行是 RELEASE_OK 或 RELEASE_FAIL <原因>。
"""
import json, os, re, subprocess, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIVE, REPO, ACCOUNT, PORT = 'https://lzrong0203.github.io/plusform-game-3d/', 'lzrong0203/plusform-game-3d', 'lzrong0203', 5293
MODES = 'good late walk greedy spill hold slow still rush tap'.split()   # stay（從不撐傘）、skip（不理土豆仔）本來就過不了關，不放


class Fail(Exception):
    pass


def step(t): print(f"RELEASE_STEP {time.strftime('%H:%M:%S')} {t}", flush=True)
def run(*a, **k): return subprocess.run(a, cwd=ROOT, capture_output=True, text=True, **k)


def git(*a):
    r = run('git', *a)
    if r.returncode: raise Fail(f"git {' '.join(a)}：{(r.stderr or r.stdout).strip()[:300]}")
    return r.stdout.strip()


def logged(name, cmd, d, env=None):
    step(name); log = d / f'{name}.log'
    with log.open('w') as f: rc = subprocess.run(['nice', '-n', '10', *cmd], cwd=ROOT, stdout=f, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, env={**os.environ, **(env or {})}).returncode
    text = log.read_text(errors='replace')
    if rc: print(text[-1800:]); raise Fail(f'{name} 沒過，看 {log}')
    return text


def preflight(ver):
    if not re.fullmatch(r'v\d+\.\d+\.\d+', ver): raise Fail('版號要寫成 v0.1.0')
    if git('branch', '--show-current') != 'dev': raise Fail('要在 dev 上')
    if git('status', '--porcelain'): raise Fail('還有沒 commit 的東西')
    n = ver[1:]; have = {'package.json': json.loads((ROOT / 'package.json').read_text())['version'], 'package-lock.json': json.loads((ROOT / 'package-lock.json').read_text())['version'], 'src/version.ts': re.search(r"VERSION = '([^']+)'", (ROOT / 'src/version.ts').read_text())[1]}
    bad = {k: v for k, v in have.items() if v != n}
    if bad: raise Fail(f'版號對不上 {n}：{bad}')
    if git('ls-remote', 'origin', f'refs/tags/{ver}') or run('git', 'rev-parse', '-q', '--verify', f'refs/tags/{ver}').returncode == 0: raise Fail(f'{ver} 用過了，換下一個版號')
    return git('rev-parse', 'HEAD')


def rec(ver):
    d = Path.home() / 'Projects/plusform-game-media/release3d' / ver; d.mkdir(parents=True, exist_ok=True); return d


def check(ver):
    sha, d = preflight(ver), rec(ver); state = d / 'state.json'; state.write_text(json.dumps({'sha': sha, 'check': False}))
    logged('unit', ['npm', 'test'], d); logged('build', ['npm', 'run', 'build'], d)
    if run('lsof', '-ti', f'tcp:{PORT}', '-sTCP:LISTEN').stdout.strip(): raise Fail(f'{PORT} 有別的程式在用')
    url = f'http://127.0.0.1:{PORT}/'; srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', 'dist'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)   # 不用 vite preview：它不准同一個專案開兩個，5292 平常開著
    try:
        for _ in range(20):
            if srv.poll() is not None: raise Fail('預覽自己關掉了')
            try: urllib.request.urlopen(url, timeout=2).read(); break
            except OSError: time.sleep(0.3)
        else: raise Fail('預覽開不起來')
        env = {'URL': url}; (d / 'play').mkdir(exist_ok=True)
        def play():
            t = ''.join(logged(f'play{i // 6 + 1}', ['node', 'tools/play.mjs', str(d / 'play'), *MODES[i:i + 6]], d, env) for i in range(0, len(MODES), 6))
            parts = {m[1]: m[2] for m in re.finditer(r'^== (\w+)\n(.*?)(?=^== |\Z)', t, re.S | re.M)}
            bad = [m for m in MODES if '結束卡' not in parts.get(m, '')]
            if bad or 'PAGEERROR' in t: raise Fail(f"自動試玩沒走到結尾：{'、'.join(bad) or '有程式錯誤'}")
            logged('save', ['node', 'tools/savetest.mjs', str(d / 'save')], d, env); logged('net', ['node', 'tools/nettest.mjs'], d, env)
        # 兩條同時跑：一條是玩法、存檔、斷線，一條是手機冒煙測試（只有它開 WebKit，量記憶體不會混到）
        with ThreadPoolExecutor(2) as ex:
            a, b = ex.submit(play), ex.submit(logged, 'smoke', ['node', 'tools/live_smoke.mjs', url, str(d / 'smoke')], d); print(b.result().strip()); a.result()
    finally: srv.terminate(); srv.wait()
    if git('rev-parse', 'HEAD') != sha or git('status', '--porcelain'): raise Fail('檢查中途改了東西，重跑 check')
    state.write_text(json.dumps({'sha': sha, 'check': True, 'time': time.strftime('%F %T')}))


def ship(ver):
    sha, f = preflight(ver), rec(ver) / 'state.json'; st = json.loads(f.read_text()) if f.exists() else {}
    if not st.get('check') or st.get('sha') != sha: raise Fail('這個 commit 還沒過 check')
    git('fetch', '-q', 'origin'); old = run('git', 'rev-parse', '-q', '--verify', 'refs/remotes/origin/main').stdout.strip()
    if old and run('git', 'merge-base', '--is-ancestor', old, sha).returncode: raise Fail('GitHub 上的 main 不在 dev 裡，先查清楚')
    prev = run('gh', 'api', 'user', '-q', '.login').stdout.strip()
    if prev != ACCOUNT and run('gh', 'auth', 'switch', '-u', ACCOUNT).returncode: raise Fail(f'gh 切不到 {ACCOUNT}')
    try:
        step(f'main {old[:7] or "（還沒有）"} → {sha[:7]}'); git('tag', ver, sha); r = run('git', 'push', '--atomic', '-q', 'origin', f'{sha}:refs/heads/main', f'refs/tags/{ver}', 'dev')
        if r.returncode: git('tag', '-d', ver); raise Fail(f'推不上去：{r.stderr.strip()[:300]}')
        got = {l.split('\t')[0] for l in git('ls-remote', 'origin', 'refs/heads/main', f'refs/tags/{ver}', 'refs/heads/dev').splitlines()}
        if got != {sha}: raise Fail(f'GitHub 上的對不上：{got}')
    finally:
        if prev and prev != ACCOUNT: run('gh', 'auth', 'switch', '-u', prev)
    f.write_text(json.dumps({**st, 'ship': time.strftime('%F %T')}))


def live(ver):
    d = rec(ver); sha = git('rev-parse', f'refs/tags/{ver}'); step('等 GitHub 部署')
    for _ in range(80):
        r = json.loads(run('gh', 'run', 'list', '-R', REPO, '--commit', sha, '--json', 'status,conclusion,databaseId').stdout or '[]')
        if r and r[0]['status'] == 'completed':
            if r[0]['conclusion'] != 'success': print(run('gh', 'run', 'view', str(r[0]['databaseId']), '-R', REPO, '--log-failed').stdout[-2500:]); raise Fail(f"部署失敗（{r[0]['conclusion']}）")
            break
        time.sleep(10)
    else: raise Fail('等太久，部署還沒好')
    step('線上版號')
    for _ in range(40):
        try:
            h = urllib.request.urlopen(f'{LIVE}?t={time.time()}', timeout=20).read().decode(); js = re.search(r'assets/game-[\w-]+\.js', h)
            if js and ver[1:] in urllib.request.urlopen(LIVE + js[0], timeout=30).read().decode(): break
        except OSError as e: print(e)
        time.sleep(10)
    else: raise Fail('線上還不是這一版')
    print(logged('live_smoke', ['node', 'tools/live_smoke.mjs', LIVE, str(d / 'live')], d).strip())


if __name__ == '__main__':
    try:
        cmd, ver = sys.argv[1:3]; {'check': check, 'ship': ship, 'live': live}[cmd](ver); print(f'RELEASE_OK {cmd} {ver}')
    except Fail as e: print(f'RELEASE_FAIL {e}'); sys.exit(1)
    except (ValueError, KeyError): print(__doc__); sys.exit(2)
