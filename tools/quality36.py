import argparse, sqlite3, pathlib, datetime, json, subprocess, time, urllib.request, concurrent.futures, os
ROOT=pathlib.Path(__file__).resolve().parents[1]
DB=ROOT/'backend/database/interviewer.db'
OUT=ROOT/'reports/phase36'
def backup(source,target):
    if not source.is_file() or target.exists(): raise RuntimeError('Missing source or target already exists')
    target.parent.mkdir(parents=True,exist_ok=True)
    with sqlite3.connect(source.as_uri()+'?mode=ro',uri=True) as a, sqlite3.connect(target) as b:
        a.backup(b)
        if b.execute('PRAGMA integrity_check').fetchone()[0]!='ok': raise RuntimeError('Integrity check failed')
    return target

def main():
    p=argparse.ArgumentParser(); p.add_argument('action',choices=['backup','restore-copy','audit','load']); p.add_argument('--source'); p.add_argument('--pid',type=int); a=p.parse_args()
    stamp=datetime.datetime.now().strftime('%Y%m%d_%H%M%S_%f')
    if a.action=='backup': print(backup(DB,ROOT/'backups'/('interviewer_'+stamp+'.db'))); return
    if a.action=='restore-copy':
        if not a.source: p.error('--source required')
        print(backup(pathlib.Path(a.source).resolve(),ROOT/'backups'/('restored_'+stamp+'.db'))); return
    if a.action=='audit':
        tracked=subprocess.check_output(['git','ls-files'],cwd=ROOT,text=True).splitlines()
        private=[x for x in tracked if 'phase35_private/' in x or x.endswith(('.db','.db-wal','.db-shm','.pem','.key','.sqlite','.sqlite3')) or pathlib.PurePosixPath(x).name.startswith('.env') and not x.endswith('.env.example')]
        print(json.dumps({'tracked_private_paths':private,'offline_browser_dependencies':'Test speech and CDN Python runtime manually','database_exists':DB.exists()},indent=2)); raise SystemExit(bool(private))
    def hit(_):
        t=time.perf_counter()
        with urllib.request.urlopen('http://127.0.0.1:8000/api/health',timeout=15) as r: status=r.status
        return {'status':status,'ms':round((time.perf_counter()-t)*1000,2)}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: rows=list(pool.map(hit,range(20)))
    result={'scope':'Local health endpoint only, not ML load','requests':rows,'mean_ms':sum(r['ms'] for r in rows)/len(rows)}
    if a.pid:
        import psutil
        result['rss_mb_after']=psutil.Process(a.pid).memory_info().rss/1048576
    OUT.mkdir(parents=True,exist_ok=True); (OUT/'load.json').write_text(json.dumps(result,indent=2)); print(json.dumps(result,indent=2))
if __name__=='__main__': main()

