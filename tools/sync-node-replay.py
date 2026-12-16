"""Copy the already-public replay bundle into the dependency-free Node package."""
import hashlib,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DEST=ROOT/'packages/fenek-replay'
def main():
    revision=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    (DEST/'assets').mkdir(parents=True,exist_ok=True)
    hashes={}
    for name in ['LICENSE','NOTICE','manifest.json','record.json','report.html']:
        data=subprocess.check_output(['git','show',f'{revision}:crates/fenek/assets/{name}'],cwd=ROOT)
        (DEST/'assets'/name).write_bytes(data)
        hashes[name]=hashlib.sha256(data).hexdigest()
    (DEST/'LICENSE').write_bytes((DEST/'assets/LICENSE').read_bytes())
    (DEST/'bundle.json').write_text(json.dumps({'schema':'fenek-node-bundle/1','repository':'https://github.com/H1nokam1Kagura/fenek-kit','commit':revision,'source':'crates/fenek/assets','files':hashes},sort_keys=True,indent=2)+'\n',encoding='utf-8')
if __name__=='__main__': main()
