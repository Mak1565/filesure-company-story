# Product Development · 16

## Record 1343

2026-12-29T08:40:29.804Z · Call

`exec` · `call_66b5f2b97c2d4aa0a9834780307eea91`

~~~~
// @exec: {"yield_time_ms": 1}
store('pv','https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app')
store('api',String.raw`preview='${load('pv')}'
def call(path='/api/filings',method='GET',etag=None,anon=False):
    assert path.startswith('/') and not path.startswith('//')
    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',preview+path,'--']
    args=['-sS','--max-time','15','-i','-X',method]
    if etag: args+=['-H','If-None-Match: '+etag]
    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)
    if p.returncode or not p.stdout.startswith(b'HTTP/'):
        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)
        raise ValueError()
    header,_,body=p.stdout.partition(b'\r\n\r\n')
    if not _: header,_,body=p.stdout.partition(b'\n\n')
    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}
    status=int(header.split()[1])
    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)
    return status,headers,body
`)
await eval(load('py'))(load('api')+`call(anon=True)
call(method='POST',anon=True)
status,h,b=call()
assert status==200 and b==base
assert call(etag=h['etag'])[0]==304
for method in ('POST','PATCH','PUT','DELETE'):
    status,headers,body=call(method=method)
    assert status==405 and headers.get('allow')=='GET'
`,"Allow testing anonymous and protected preview reads, conditional GET, and rejection of empty write requests using Vercel CLI?")

~~~~

## Record 1344

2026-12-29T08:40:29.859Z · Output

`exec` · `call_66b5f2b97c2d4aa0a9834780307eea91`

~~~~
Script running with cell ID 10
Wall time 0.0 seconds
Output:

~~~~

## Record 1345

2026-12-29T08:40:34.478Z · Call

`exec` · `call_7ea085f7b90d4706a2b150c3148ba449`

~~~~
text(await tools.write_stdin({session_id:44170,chars:'',max_output_tokens:350,yield_time_ms:1000}))
await eval(load('r'))(`Get-ChildItem test-results -Name | Select-Object -First 4; Get-Process -Name node -ErrorAction SilentlyContinue | Select-Object Id,StartTime; git grep -n -E 'DQ-04|DQ-07' src/data | Select-Object -First 22; Get-Content src/features/company-story/*Chart*.tsx -ErrorAction SilentlyContinue | Select-Object -First 60`)

~~~~

## Record 1346

2026-12-29T08:43:11.473Z · Output

`exec` · `call_7ea085f7b90d4706a2b150c3148ba449`

~~~~
Script running with cell ID 11
Wall time 31.0 seconds
Output:

~~~~

## Record 1347

2026-12-29T08:43:16.888Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:43:16.888Z","ordinal":3687,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-8d94dfe3-5d66-43e7-ace7-8b854f7397b6","process_id":"62237","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',preview+path,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\ncall(anon=True)\ncall(method='POST',anon=True)\nstatus,h,b=call()\nassert status==200 and b==base\nassert call(etag=h['etag'])[0]==304\nfor method in ('POST','PATCH','PUT','DELETE'):\n    status,headers,body=call(method=method)\n    assert status==405 and headers.get('allow')=='GET'\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\n"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',preview+path,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\ncall(anon=True)\ncall(method='POST',anon=True)\nstatus,h,b=call()\nassert status==200 and b==base\nassert call(etag=h['etag'])[0]==304\nfor method in ('POST','PATCH','PUT','DELETE'):\n    status,headers,body=call(method=method)\n    assert status==405 and headers.get('allow')=='GET'\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\n"}],"source":"unified_exec_startup","status":"failed","aggregated_output":"Anonymous GET /api/filings 302 revision - size 263 exact baseline False\r\nAnonymous POST /api/filings 302 revision - size 263 exact baseline False\r\nPreview GET /api/filings 302 revision - size 263 exact baseline False\r\nSanitized exception AssertionError None [60]\r\n","exit_code":1,"duration":{"secs":5,"nanos":257740600}},"started_at_ms":1798533629914,"completed_at_ms":1798533796888}}
~~~~

## Record 1348

2026-12-29T08:43:17.349Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:43:17.349Z","ordinal":3688,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-4ff193e0-1ed1-4549-b077-f7ef8d2f1671","process_id":"17763","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-ChildItem test-results -Name | Select-Object -First 4; Get-Process -Name node -ErrorAction SilentlyContinue | Select-Object Id,StartTime; git grep -n -E 'DQ-04|DQ-07' src/data | Select-Object -First 22; Get-Content src/features/company-story/*Chart*.tsx -ErrorAction SilentlyContinue | Select-Object -First 60"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-ChildItem test-results -Name | Select-Object -First 4; Get-Process -Name node -ErrorAction SilentlyContinue | Select-Object Id,StartTime; git grep -n -E 'DQ-04|DQ-07' src/data | Select-Object -First 22; Get-Content src/features/company-story/*Chart*.tsx -ErrorAction SilentlyContinue | Select-Object -First 60"}],"source":"unified_exec_startup","status":"failed","aggregated_output":"accessibility-company-prof-787d6-ted-WCAG-A-or-AA-violations\r\naccessibility-expanded-qua-6679d-emains-accessible-on-mobile\r\ncompany-story-chart-keyboa-d716f-missing-and-flagged-periods\r\ncompany-story-chart-toolti-64d9f-ed-values-and-review-status\r\nsrc/data/ingest.ts:149:      if (state === 'missing') add({ code: 'DQ-04', kind: 'warning', message: 'No Accounts filing is available for this financial year. Values are missing.', indexes: [], years: [year] })\r\nsrc/data/ingest.ts:173:    add({ code: 'DQ-07', kind: 'warning', message, indexes: indexes([p.record!]), years: [p.year] })\r\nsrc/data/types.ts:3:export type IssueCode = 'DQ-01' | 'DQ-02' | 'DQ-03' | 'DQ-04' | 'DQ-05' |\r\nsrc/data/types.ts:4:  'DQ-06' | 'DQ-07' | 'DQ-08' | 'DQ-09' | 'invalid-record' | 'id-conflict' | 'ambiguous-accounts'\r\n","exit_code":1,"duration":{"secs":0,"nanos":744984600}},"started_at_ms":1798533796440,"completed_at_ms":1798533797349}}
~~~~

## Record 1349

2026-12-29T08:43:21.133Z · Call

`wait` · `call_7025d61973274480998e771d4c9af4dd`

~~~~
{"cell_id":"10","yield_time_ms":1000}
~~~~

## Record 1350

2026-12-29T08:43:21.189Z · Output

`wait` · `call_7025d61973274480998e771d4c9af4dd`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
Anonymous GET /api/filings 302 revision - size 263 exact baseline False
Anonymous POST /api/filings 302 revision - size 263 exact baseline False
Preview GET /api/filings 302 revision - size 263 exact baseline False
Sanitized exception AssertionError None [60]

~~~~

## Record 1351

2026-12-29T08:43:28.202Z · Call

`wait` · `call_af62f470a2c24379ae3186991ebc9df3`

~~~~
{"cell_id":"11","yield_time_ms":1000}
~~~~

## Record 1352

2026-12-29T08:43:28.252Z · Output

`wait` · `call_af62f470a2c24379ae3186991ebc9df3`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"e86b2e","wall_time_seconds":161.9227384,"session_id":44170,"original_token_count":0,"output":""}
~~~~

~~~~
accessibility-company-prof-787d6-ted-WCAG-A-or-AA-violations
accessibility-expanded-qua-6679d-emains-accessible-on-mobile
company-story-chart-keyboa-d716f-missing-and-flagged-periods
company-story-chart-toolti-64d9f-ed-values-and-review-status
src/data/ingest.ts:149:      if (state === 'missing') add({ code: 'DQ-04', kind: 'warning', message: 'No Accounts filing is available for this financial year. Values are missing.', indexes: [], years: [year] })
src/data/ingest.ts:173:    add({ code: 'DQ-07', kind: 'warning', message, indexes: indexes([p.record!]), years: [p.year] })
src/data/types.ts:3:export type IssueCode = 'DQ-01' | 'DQ-02' | 'DQ-03' | 'DQ-04' | 'DQ-05' |
src/data/types.ts:4:  'DQ-06' | 'DQ-07' | 'DQ-08' | 'DQ-09' | 'invalid-record' | 'id-conflict' | 'ambiguous-accounts'

~~~~

## Record 1353

2026-12-29T08:43:32.789Z · Call

`exec` · `call_544f7cfecbf9421a8a8d319e10f8061f`

~~~~
let a=await tools.web__run({open:[{ref_id:'https://vercel.com/docs/cli/curl'}],search_query:[{q:"site:vercel.com CLI protected preview JWT team signed token vercel curl shareable link per deployment protection API create preview link"}],response_length:"short"});text(a.split('\n').filter(x=>/secret|bypass|token|vercel link/.test(x)).slice(0,28))

~~~~

## Record 1354

2026-12-29T08:43:34.786Z · Extension

~~~~json
{"timestamp":"2026-12-29T08:43:34.786Z","ordinal":3705,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"Extension","kind":"web.search","id":"exec-c00a24cc-8dac-4af9-9456-421d80b1f053","query":"site:vercel.com CLI protected preview JWT team signed token vercel curl shareable link per deployment protection API create preview link","action":{"type":"search","query":"site:vercel.com CLI protected preview JWT team signed token vercel curl shareable link per deployment protection API create preview link","queries":null},"results":[{"type":"text_result","domain":"vercel.com","ref_id":"turn19search0","snippet":"The `vercel curl` command works like `curl`, but automatically handles deployment protection bypass tokens for you. When your project has Deployment Protection enabled, this command","title":"vercel curl | Vercel Documentation","url":"https://vercel.com/docs/cli/curl"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search1","snippet":"Copy for LLM View Markdown Ask AI about this page ... `curl -fsSL https://vercel.com/setup.sh | bash` ... Each deployment gets an automatically generated URL, and","title":"Environments | Vercel Documentation","url":"https://vercel.com/docs/deployments/environments"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search2","snippet":"Copy for LLM View Markdown Ask AI about this page ... Shareable links allow external users to securely access your deployments through a query string","title":"Sharable Links | Vercel Documentation","url":"https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search3","snippet":"* Select Share in the Vercel Toolbar menu, copy the URL and send it to them ... The collaborator does not need to have a","title":"Sharing a Preview Deployment | Vercel Documentation","url":"https://vercel.com/docs/deployments/sharing-deployments"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search4","snippet":"Use this guide to set up and deploy a Vercel project entirely from the CLI. You'll link your local project, pull environment variables, test locally,","title":"Deploying a project from the CLI | Vercel Documentation","url":"https://vercel.com/docs/projects/deploy-from-cli"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search5","snippet":"You can now use native `curl` syntax with the Vercel CLI. The `vercel curl` command accepts full URLs, bare hostnames, and the `--url` flag, and","title":"Use native curl syntax with Vercel CLI","url":"https://vercel.com/changelog/use-native-curl-syntax-with-vercel-cli"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search6","snippet":"There's usually a sub-folder for leaked photos that came from someone's preview URL: a staging build for an upcoming drop, indexed by Google, shared in","title":"Deployment Protection | Vercel Academy","url":"https://vercel.com/academy/optimize-your-vercel-account/deployment-protection"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search7","snippet":"Today we're thrilled to announce added privacy controls across all plans, including the ability to secure their preview deployments behind Vercel Authentication with just one","title":"Deployment Protection: Added security controls now available on all plans - Vercel","url":"https://vercel.com/blog/protecting-deployments"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search8","snippet":"Protected Source Maps gates `.map` file requests behind Vercel Authentication, so you can ship browser source maps to production without exposing source code. ... You","title":"Deployment Protection on Vercel | Vercel Documentation","url":"https://vercel.com/docs/deployment-protection"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search9","snippet":"You can manage Password Protection using the Vercel API endpoint to update an existing project with the following body. ... Password Protection checks every request","title":"Password Protection | Vercel Documentation","url":"https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/password-protection"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search10","snippet":"* Shareable Links: Enable external users to access specific branch deployments by appending a secure query parameter to the URL ... Each caller authenticates by","title":"Bypass Deployment Protection for testing, sharing, and automation | Vercel Documentation","url":"https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19search11","snippet":"Writes the Deployment URL output from the `deploy` command to a text file. ... Build the project locally and deploy it as a temporary deployment,","title":"Deploying Projects from Vercel CLI | Vercel Documentation","url":"https://vercel.com/docs/cli/deploying-from-cli"},{"type":"text_result","domain":"assets.vercel.com","ref_id":"turn19search12","snippet":"Once a build is verified, the next step is preparing it for release. ... The goal is to surface issues early, harden configuration, and make","title":"Phase 4: PreProd & Ship","url":"https://assets.vercel.com/image/upload/v1745532177/front/security/Secured_modern_SDLC.pdf#page=8"},{"type":"text_result","domain":"vercel.com","ref_id":"turn19view0","snippet":"Total lines: 782","thumbnail_url":"https://images.openai.com/static-rsc-1/BbWR4AwZS0fP-PheePq231E3HsBpJW4YYzWCY2JIoB-JbFJG4CK_vL6LC9hYICYMxSLlZ-OP8K0H7j5EMWcZfPrlFtywpxHw4lFb1IKwKaE","title":"vercel curl | Vercel Documentation","url":"https://vercel.com/docs/cli/curl"}]},"started_at_ms":1798533812821,"completed_at_ms":1798533814786}}
~~~~

## Record 1355

2026-12-29T08:43:34.827Z · Output

`exec` · `call_544f7cfecbf9421a8a8d319e10f8061f`

~~~~
Script completed
Wall time 2.0 seconds
Output:

~~~~

~~~~
["citeturn19search0 [wordlim: 200] Published: last month; Crawled: today; The `vercel curl` command works like `curl`, but automatically handles deployment protection bypass tokens for you. When your project has Deployment Protection enabled, this command lets you test protected deployments without manually managing bypass secrets. ...","When you pass a full URL, a bare hostname, or the `--deployment` option, the CLI resolves the deployment's owning project to source the protection bypass token, so a linked project is not required. ...","Use it in non-interactive environments like CI, or run `vercel link` ahead of time to link your project and avoid the prompt entirely. ...","If automatic token creation fails, you can create a bypass secret manually in the Vercel Dashboard: ...","To create an Authorization Bearer token, see the access token section of the API documentation. ...","  * `vercel curl`: Pass the full preview URL, and the Vercel CLI adds a protection bypass token to the request.","Sharable Links | Vercel Documentation (https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links)","citeturn19search5 [wordlim: 200] Published: 7 months ago; Crawled: today; You can now use native `curl` syntax with the Vercel CLI. The `vercel curl` command accepts full URLs, bare hostnames, and the `--url` flag, and uses your Vercel auth to bypass Deployment Protection. ...","Set up Protection Bypass for Automation when you enable Password Protection, and send the secret in the `x-vercel-protection-bypass` header. ...","    `curl -I -H \"x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET\" \\","With All Deployments, visitors need the password for every preview and production URL, unless they use a bypass method.","Bypass Deployment Protection for testing, sharing, and automation | Vercel Documentation (https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection)","Each caller authenticates by attaching a short-lived OIDC token, so you don't need to share a secret or open the deployment to the public.","The setting groups callers as Vercel Projects (other projects in the same team, with this project pinned for self-access) and External Services (non-Vercel workloads that present a token from their own identity provider). ...","For example, if you add `preview-branch-name.vercel.app` to Deployment Protection Exceptions, this domain becomes publicly accessible, bypassing the project's deployment protection settings. ...","`VERCEL_TOKEN`  | A token that you create on your tokens page","`VERCEL_ORG_ID`  | The `orgId` from `.vercel/project.json`, which `vercel link` creates when you run it locally ..."]
~~~~

## Record 1356

2026-12-29T08:43:45.207Z · Call

`exec` · `call_228d9719d61d4f9489b11bb45b0c4641`

~~~~
// @exec: {"yield_time_ms": 5}
await eval(load("py"))(load('api')+String.raw`
print('preview metadata')
sys.stdout.reconfigure(errors='ignore')
a=sp.run([vc,'inspect',preview],capture_output=True,timeout=30)
print(*[x.strip() for x in (a.stdout+a.stderr).decode('utf8','replace').splitlines() if any(z in x for z in ['Ready','Preview','preview','git-feature','Building','Error','api/filings'])],sep='\n')
r=sp.run([vc,'curl','/api/filings','--deployment',preview,'--','-sS','-i'],capture_output=True,timeout=35,stdin=sp.DEVNULL)
print('status',r.returncode,'exact baseline',r.stdout.endswith(base))
print(*[x for x in r.stdout.decode(errors='ignore').splitlines() if re.match('^(HTTP/|x-filings-|etag:|cache-control:)',x,re.I)],sep='\n')
for line in r.stderr.decode('utf8','ignore').splitlines():
    if len(line)<300 and not any(w in line.lower() for w in ['authorization:','bearer','cookie','https://','secret=','token=','password']):print(re.sub(r'\S{18,}','[redacted]',line))
`, 'Allow a protected preview check by deployment URL, and a rerun of the local Playwright suite using the installed browser outside the restricted sandbox?',`npm.cmd run test:e2e`,{max_output_tokens:850})

~~~~

## Record 1357

2026-12-29T08:43:45.342Z · Output

`exec` · `call_228d9719d61d4f9489b11bb45b0c4641`

~~~~
Script running with cell ID 13
Wall time 0.0 seconds
Output:

~~~~

## Record 1358

2026-12-29T08:43:59.116Z · Call

`exec` · `call_da39cb170af54200985419ce1b171104`

~~~~
await eval(load('r'))(`Get-Content src/data/ingest.ts | Select-Object -Skip 115 -First 74; Get-Content (Get-ChildItem test-results -Filter error-context.md -Recurse | Select-Object -First 1).FullName -TotalCount 22 -ErrorAction SilentlyContinue; git status -sb`)

~~~~

## Record 1359

2026-12-29T08:44:00.090Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:44:00.090Z","ordinal":3718,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-16783d98-e2c0-4f43-b373-34c82d51dd39","process_id":"15981","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-Content src/data/ingest.ts | Select-Object -Skip 115 -First 74; Get-Content (Get-ChildItem test-results -Filter error-context.md -Recurse | Select-Object -First 1).FullName -TotalCount 22 -ErrorAction SilentlyContinue; git status -sb"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-Content src/data/ingest.ts | Select-Object -Skip 115 -First 74; Get-Content (Get-ChildItem test-results -Filter error-context.md -Recurse | Select-Object -First 1).FullName -TotalCount 22 -ErrorAction SilentlyContinue; git status -sb"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"      rows.filter(r => r.status !== 'conflict').forEach(r => { r.status = 'ambiguous' })\r\n      continue\r\n    }\r\n    if (rows.some(r => r.status === 'conflict')) {\r\n      rows.filter(r => r.status !== 'conflict').forEach(r => { r.status = 'ambiguous' })\r\n      continue\r\n    }\r\n    if (rows.length === 1 && rows[0]) {\r\n      selected.set(year, rows[0])\r\n      continue\r\n    }\r\n    const revised = rows.filter(r => r.filing.form === 'Accounts' && r.filing.note?.trim().toLowerCase() === 'revised')\r\n    const candidate = revised.length === 1 ? revised[0] : undefined\r\n    if (candidate && rows.every(r => r === candidate || r.filed < candidate.filed)) {\r\n      rows.filter(r => r !== candidate).forEach(r => { r.status = 'superseded' })\r\n      selected.set(year, candidate)\r\n      add({ code: 'DQ-05', kind: 'resolved', message: 'The explicitly revised, later account is primary. Earlier accounts remain available as superseded evidence.', indexes: indexes(rows), years: [year] })\r\n    } else {\r\n      rows.forEach(r => { r.status = 'ambiguous' })\r\n      add({ code: 'ambiguous-accounts', kind: 'warning', message: 'Multiple accounts lack an unambiguous later revision. No account was selected.', indexes: indexes(rows), years: [year] })\r\n    }\r\n  }\r\n\r\n  const starts = [...new Set([...accountGroups.keys(), ...invalidAccountYears])].map(y => financialYearStart(y) as number).sort((a, b) => a - b)\r\n  const periods: Period[] = []\r\n  const first = starts[0]\r\n  const last = starts[starts.length - 1]\r\n  if (first !== undefined && last !== undefined) {\r\n    for (let y = first; y <= last; y++) {\r\n      const year = financialYearLabel(y)\r\n      const record = selected.get(year) ?? null\r\n      const state = invalidAccountYears.has(year) ? 'invalid' : record ? 'available' : accountGroups.has(year) ? 'ambiguous' : 'missing'\r\n      periods.push({ year, state, record, suspect: false })\r\n      if (state === 'missing') add({ code: 'DQ-04', kind: 'warning', message: 'No Accounts filing is available for this financial year. Values are missing.', indexes: [], years: [year] })\r\n    }\r\n  }\r\n  detectMagnitudeAnomalies(periods, add)\r\n  const events = records.filter(r => r.status === 'event').sort((a, b) =>\r\n    compareText(a.filed, b.filed) || a.sources[0]!.index - b.sources[0]!.index)\r\n  detectLoanChronology(events, add)\r\n  const returns = events.filter(r => r.filing.form === 'Annual return')\r\n  if (returns.length) add({ code: 'DQ-09', kind: 'info', message: 'Annual returns describe only the financial years reported. Other years have no shareholder observation in this dataset.', indexes: indexes(returns), years: returns.flatMap(r => r.filing.financial_year ? [r.filing.financial_year] : []) })\r\n\r\n  return { ok: true, data: { company, note: note ?? null, records, events, periods, issues, rawCount: filings.length, rejected } }\r\n}\r\n\r\ntype AddIssue = (issue: Issue) => void\r\n\r\n/** Group observed positive revenues into levels separated by tenfold jumps.\r\n * An isolated interior level suggests a run to review. A lasting step flags\r\n * only its first observation. Missing years never become comparison bases. */\r\nfunction detectMagnitudeAnomalies(periods: Period[], add: AddIssue): void {\r\n  const observed = periods.filter(p => p.record?.amountsInr)\r\n  const revenue = (p: Period) => p.record!.amountsInr!.revenue\r\n  const flag = (p: Period, message: string) => {\r\n    if (p.suspect) return\r\n    p.suspect = true\r\n    add({ code: 'DQ-07', kind: 'warning', message, indexes: indexes([p.record!]), years: [p.year] })\r\n  }\r\n  const levels: Period[][] = []\r\n  for (const p of observed) {\r\n    const last = levels[levels.length - 1]\r\n    const prior = last?.[last.length - 1]\r\n    if (revenue(p) <= 0) {\r\n      levels.push([p])\r\n    } else if (!last || !prior || revenue(prior) <= 0 ||\r\n      Math.max(revenue(p), revenue(prior)) / Math.min(revenue(p), revenue(prior)) >= 10) {\r\n      levels.push([p])\r\n    } else last.push(p)\r\n  }\r\n  const direction = (a: number, b: number) => a > 0 && b > 0 && a / b >= 10 ? 1\r\n    : a > 0 && b > 0 && b / a >= 10 ? -1 : 0\r\n  for (let i = 0; i < levels.length; i++) {\r\n    const level = levels[i]!\r\n# Instructions\r\n\r\n- Following Playwright test failed.\r\n- Explain why, be concise, respect Playwright best practices.\r\n- Provide a snippet of code with the fix, if possible.\r\n\r\n# Test info\r\n\r\n- Name: accessibility.spec.ts >> company profile has no automatically detected WCAG A or AA violations\r\n- Location: tests\\e2e\\accessibility.spec.ts:4:1\r\n\r\n# Error details\r\n\r\n```\r\nError: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\r\n╔════════════════════════════════════════════════════════════╗\r\n║ Looks like Playwright was just installed or updated.       ║\r\n║ Please run the following command to download new browsers: ║\r\n║                                                            ║\r\n║     npx playwright install                                 ║\r\n║                                                            ║\r\n║ <3 Playwright Team                                         ║\r\n## feature/versioned-filings...origin/feature/versioned-filings\n","exit_code":0,"duration":{"secs":0,"nanos":742001200}},"started_at_ms":1798533839174,"completed_at_ms":1798533840090}}
~~~~

## Record 1360

2026-12-29T08:45:36.361Z · Output

`exec` · `call_da39cb170af54200985419ce1b171104`

~~~~
Script running with cell ID 14
Wall time 31.0 seconds
Output:

~~~~

## Record 1361

2026-12-29T08:45:46.615Z · Call

`wait` · `call_38605e88edc645f6bced8d89be1957bb`

~~~~
{"cell_id":"13","yield_time_ms":1000}
~~~~

## Record 1362

2026-12-29T08:45:46.632Z · Output

`wait` · `call_38605e88edc645f6bced8d89be1957bb`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
preview metadata
target	preview
status	 Ready
 https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app
  api/filings (613.73KB) [iad1]
status 0 exact baseline True
HTTP/1.1 200 OK
Cache-Control: no-store
Etag: W/"1-ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c"
X-Filings-Published-At: 2026-12-28T20:20:25.067Z
X-Filings-Revision: 1
X-Filings-Sha256: ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c
! This request bypasses Deployment Protection, so its response doesn't show whether the URL is public.

  To check public access:

> filesure-company-story@0.1.0 test:e2e
> playwright test

[WebServer] (node:3800) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
[WebServer] (node:22136) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)

~~~~

~~~~
57130
~~~~

## Record 1363

2026-12-29T08:45:47.078Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:45:47.078Z","ordinal":3727,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-9134ced1-35c6-41d4-98cf-ae39b4f8b6bc","process_id":"57130","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',preview+path,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\n\nprint('preview metadata')\nsys.stdout.reconfigure(errors='ignore')\na=sp.run([vc,'inspect',preview],capture_output=True,timeout=30)\nprint(*[x.strip() for x in (a.stdout+a.stderr).decode('utf8','replace').splitlines() if any(z in x for z in ['Ready','Preview','preview','git-feature','Building','Error','api/filings'])],sep='\\n')\nr=sp.run([vc,'curl','/api/filings','--deployment',preview,'--','-sS','-i'],capture_output=True,timeout=35,stdin=sp.DEVNULL)\nprint('status',r.returncode,'exact baseline',r.stdout.endswith(base))\nprint(*[x for x in r.stdout.decode(errors='ignore').splitlines() if re.match('^(HTTP/|x-filings-|etag:|cache-control:)',x,re.I)],sep='\\n')\nfor line in r.stderr.decode('utf8','ignore').splitlines():\n    if len(line)<300 and not any(w in line.lower() for w in ['authorization:','bearer','cookie','https://','secret=','token=','password']):print(re.sub(r'\\S{18,}','[redacted]',line))\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\nnpm.cmd run test:e2e"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',preview+path,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\n\nprint('preview metadata')\nsys.stdout.reconfigure(errors='ignore')\na=sp.run([vc,'inspect',preview],capture_output=True,timeout=30)\nprint(*[x.strip() for x in (a.stdout+a.stderr).decode('utf8','replace').splitlines() if any(z in x for z in ['Ready','Preview','preview','git-feature','Building','Error','api/filings'])],sep='\\n')\nr=sp.run([vc,'curl','/api/filings','--deployment',preview,'--','-sS','-i'],capture_output=True,timeout=35,stdin=sp.DEVNULL)\nprint('status',r.returncode,'exact baseline',r.stdout.endswith(base))\nprint(*[x for x in r.stdout.decode(errors='ignore').splitlines() if re.match('^(HTTP/|x-filings-|etag:|cache-control:)',x,re.I)],sep='\\n')\nfor line in r.stderr.decode('utf8','ignore').splitlines():\n    if len(line)<300 and not any(w in line.lower() for w in ['authorization:','bearer','cookie','https://','secret=','token=','password']):print(re.sub(r'\\S{18,}','[redacted]',line))\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\nnpm.cmd run test:e2e"}],"source":"unified_exec_startup","status":"failed","aggregated_output":"preview metadata\r\ntarget\tpreview\r\nstatus\t Ready\r\n https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app\r\n  api/filings (613.73KB) [iad1]\r\nstatus 0 exact baseline True\r\nHTTP/1.1 200 OK\r\nCache-Control: no-store\r\nEtag: W/\"1-ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\"\r\nX-Filings-Published-At: 2026-12-28T20:20:25.067Z\r\nX-Filings-Revision: 1\r\nX-Filings-Sha256: ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\n! This request bypasses Deployment Protection, so its response doesn't show whether the URL is public.\r\n\r\n  To check public access:\r\n\n> filesure-company-story@0.1.0 test:e2e\n> playwright test\n\n[WebServer] (node:3800) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n[WebServer] (node:22136) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n[WebServer] error when starting preview server:\n[WebServer]   Plugin: vite:command-lock\n[WebServer]   Error: Found another Vite preview process for this project at http://127.0.0.1:4173/ (PID 15280).\n[WebServer]   Pass --bypass-lock to bypass this check.\n[WebServer]       at scanCommandLocks (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:751:9)\n[WebServer]       at async Object.publish (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:818:4)\n[WebServer]       at async BasicMinimalPluginContext.configureServer (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:862:3)\n[WebServer]       at async preview (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/chunks/node.js:37205:92)\n[WebServer]       at async CAC.<anonymous> (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:1076:18) {\n[WebServer]     plugin: 'vite:command-lock',\n[WebServer]     hook: 'configurePreviewServer'\n[WebServer]   }\nError: Process from config.webServer was not able to start. Exit code: 1\n\n","exit_code":1,"duration":{"secs":10,"nanos":498961400}},"started_at_ms":1798533825251,"completed_at_ms":1798533947078}}
~~~~

## Record 1364

2026-12-29T08:45:50.011Z · Call

`wait` · `call_b705b65e36914e68b3bf83db254fb00c`

~~~~
{"cell_id":"14","yield_time_ms":1000}
~~~~

## Record 1365

2026-12-29T08:45:50.069Z · Output

`wait` · `call_b705b65e36914e68b3bf83db254fb00c`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
      rows.filter(r => r.status !== 'conflict').forEach(r => { r.status = 'ambiguous' })
      continue
    }
    if (rows.some(r => r.status === 'conflict')) {
      rows.filter(r => r.status !== 'conflict').forEach(r => { r.status = 'ambiguous' })
      continue
    }
    if (rows.length === 1 && rows[0]) {
      selected.set(year, rows[0])
      continue
    }
    const revised = rows.filter(r => r.filing.form === 'Accounts' && r.filing.note?.trim().toLowerCase() === 'revised')
    const candidate = revised.length === 1 ? revised[0] : undefined
    if (candidate && rows.every(r => r === candidate || r.filed < candidate.filed)) {
      rows.filter(r => r !== candidate).forEach(r => { r.status = 'superseded' })
      selected.set(year, candidate)
      add({ code: 'DQ-05', kind: 'resolved', message: 'The explicitly revised, later account is primary. Earlier accounts remain available as superseded evidence.', indexes: indexes(rows), years: [year] })
    } else {
      rows.forEach(r => { r.status = 'ambiguous' })
      add({ code: 'ambiguous-accounts', kind: 'warning', message: 'Multiple accounts lack an unambiguous later revision. No account was selected.', indexes: indexes(rows), years: [year] })
    }
  }

  const starts = [...new Set([...accountGroups.keys(), ...invalidAccountYears])].map(y => financialYearStart(y) as number).sort((a, b) => a - b)
  const periods: Period[] = []
  const first = starts[0]
  const last = starts[starts.length - 1]
  if (first !== undefined && last !== undefined) {
    for (let y = first; y <= last; y++) {
      const year = financialYearLabel(y)
      const record = selected.get(year) ?? null
      const state = invalidAccountYears.has(year) ? 'invalid' : record ? 'available' : accountGroups.has(year) ? 'ambiguous' : 'missing'
      periods.push({ year, state, record, suspect: false })
      if (state === 'missing') add({ code: 'DQ-04', kind: 'warning', message: 'No Accounts filing is available for this financial year. Values are missing.', indexes: [], years: [year] })
    }
  }
  detectMagnitudeAnomalies(periods, add)
  const events = records.filter(r => r.status === 'event').sort((a, b) =>
    compareText(a.filed, b.filed) || a.sources[0]!.index - b.sources[0]!.index)
  detectLoanChronology(events, add)
  const returns = events.filter(r => r.filing.form === 'Annual return')
  if (returns.length) add({ code: 'DQ-09', kind: 'info', message: 'Annual returns describe only the financial years reported. Other years have no shareholder observation in this dataset.', indexes: indexes(returns), years: returns.flatMap(r => r.filing.financial_year ? [r.filing.financial_year] : []) })

  return { ok: true, data: { company, note: note ?? null, records, events, periods, issues, rawCount: filings.length, rejected } }
}

type AddIssue = (issue: Issue) => void

/** Group observed positive revenues into levels separated by tenfold jumps.
 * An isolated interior level suggests a run to review. A lasting step flags
 * only its first observation. Missing years never become comparison bases. */
function detectMagnitudeAnomalies(periods: Period[], add: AddIssue): void {
  const observed = periods.filter(p => p.record?.amountsInr)
  const revenue = (p: Period) => p.record!.amountsInr!.revenue
  const flag = (p: Period, message: string) => {
    if (p.suspect) return
    p.suspect = true
    add({ code: 'DQ-07', kind: 'warning', message, indexes: indexes([p.record!]), years: [p.year] })
  }
  const levels: Period[][] = []
  for (const p of observed) {
    const last = levels[levels.length - 1]
    const prior = last?.[last.length - 1]
    if (revenue(p) <= 0) {
      levels.push([p])
    } else if (!last || !prior || revenue(prior) <= 0 ||
      Math.max(revenue(p), revenue(prior)) / Math.min(revenue(p), revenue(prior)) >= 10) {
      levels.push([p])
    } else last.push(p)
  }
  const direction = (a: number, b: number) => a > 0 && b > 0 && a / b >= 10 ? 1
    : a > 0 && b > 0 && b / a >= 10 ? -1 : 0
  for (let i = 0; i < levels.length; i++) {
    const level = levels[i]!
# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> company profile has no automatically detected WCAG A or AA violations
- Location: tests\e2e\accessibility.spec.ts:4:1

# Error details

```
Error: browserType.launch: Executable doesn't exist at C:\Users\MAKRAND\AppData\Local\Packages\openai.codex_2p2nqsd0c76g0\AC\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\ms-playwright\chromium_headless_shell-1260\chrome-headless-shell-win64\chrome-headless-shell.exe
╔════════════════════════════════════════════════════════════╗
║ Looks like Playwright was just installed or updated.       ║
║ Please run the following command to download new browsers: ║
║                                                            ║
║     npx playwright install                                 ║
║                                                            ║
║ <3 Playwright Team                                         ║
## feature/versioned-filings...origin/feature/versioned-filings

~~~~

## Record 1366

2026-12-29T08:45:56.806Z · Call

`exec` · `call_a9483d67617a494bb12b0323228d6b82`

~~~~
await eval(load('poll'))(57130)
text(typeof load("api"))

~~~~

## Record 1367

2026-12-29T08:45:56.841Z · Output

`exec` · `call_a9483d67617a494bb12b0323228d6b82`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"21161a","wall_time_seconds":0.0000134,"exit_code":1,"original_token_count":276,"output":"[WebServer] error when starting preview server:\n[WebServer]   Plugin: vite:command-lock\n[WebServer]   Error: Found another Vite preview process for this project at http://127.0.0.1:4173/ (PID 15280).\n[WebServer]   Pass --bypass-lock to bypass this check.\n[WebServer]       at scanCommandLocks (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:751:9)\n[WebServer]       at async Object.publish (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:818:4)\n[WebServer]       at async BasicMinimalPluginContext.configureServer (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:862:3)\n[WebServer]       at async preview (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/chunks/node.js:37205:92)\n[WebServer]       at async CAC.<anonymous> (file:///D:/Projects/FileSure%20Assessment/node_modules/vite/dist/node/cli.js:1076:18) {\n[WebServer]     plugin: 'vite:command-lock',\n[WebServer]     hook: 'configurePreviewServer'\n[WebServer]   }\nError: Process from config.webServer was not able to start. Exit code: 1\n\n"}
~~~~

~~~~
string
~~~~

## Record 1368

2026-12-29T08:46:09.313Z · Call

`exec` · `call_8d97fb76a7c94e4a858b9ab0727bb85c`

~~~~
// @exec: {"yield_time_ms": 1}
store('api',load('api').replace("[vc,'curl',preview+path,'--']","[vc,'curl',path,'--deployment',preview,'--']"))
store('checks',`status,h,b=call()
assert status==200 and b==base and h['x-filings-sha256']==hashlib.sha256(base).hexdigest()
assert call(etag=h['etag'])[0]==304
for method in ('POST','PATCH','PUT','DELETE'):
    status,headers,body=call(method=method)
    print('Allow GET',headers.get('allow')=='GET')
    assert status==405 and headers.get('allow')=='GET'
assert current()[2].encode()==base
`)
await eval(load('py'))(load('api')+load("checks"),'Allow the authenticated preview API regression checks and rerun Playwright with the installed browsers after closing only the stuck test server from this run?',`$old=Get-CimInstance Win32_Process -Filter 'ProcessId=15280'
if ($old.Name -eq 'node.exe' -and $old.CommandLine -match 'vite.*preview.*4173' -and $old.CommandLine -match 'FileSure Assessment'){Stop-Process -Id 15280}
npm.cmd run test:e2e`,{max_output_tokens:600})

~~~~

## Record 1369

2026-12-29T08:46:09.400Z · Output

`exec` · `call_8d97fb76a7c94e4a858b9ab0727bb85c`

~~~~
Script running with cell ID 16
Wall time 0.0 seconds
Output:

~~~~

## Record 1370

2026-12-29T08:46:17.294Z · Call

`exec` · `call_6f8d5649356c464593d147f45a088745`

~~~~
await eval(load("r"))(`git grep -n 'profit-chart\\|revenue-chart\\|No accounts\\|recharts-bar\\|quality-\\|unresolved concern' -- src | Select-Object -First 30; Get-Content dist/index.html; git status --short; Get-ChildItem .visual-check -Name | Select-String hosted`)

~~~~

## Record 1371

2026-12-29T08:46:18.297Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:46:18.297Z","ordinal":3752,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-a8a3ed99-ab8d-4a22-98a5-bf9cf5cec638","process_id":"30825","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","git grep -n 'profit-chart\\|revenue-chart\\|No accounts\\|recharts-bar\\|quality-\\|unresolved concern' -- src | Select-Object -First 30; Get-Content dist/index.html; git status --short; Get-ChildItem .visual-check -Name | Select-String hosted"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"git grep -n 'profit-chart\\|revenue-chart\\|No accounts\\|recharts-bar\\|quality-\\|unresolved concern' -- src | Select-Object -First 30; Get-Content dist/index.html; git status --short; Get-ChildItem .visual-check -Name | Select-String hosted"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"src/features/company-story/Journey.tsx:67:                    {s.period.suspect && <span className=\"quality-status warning\">Needs review</span>}</span>\r\nsrc/features/company-story/Overview.tsx:36:      <div className=\"quality-brief\" aria-label=\"Data quality summary\">\r\nsrc/features/company-story/Overview.tsx:37:        <span className=\"quality-brief-title\"><ShieldCheck size={17} /> Data quality</span>\r\nsrc/features/company-story/Overview.tsx:38:        <span className=\"quality-brief-count\">{resolved} resolved · {unresolved} unresolved {unresolved === 1 ? 'concern' : 'concerns'}</span>\r\nsrc/features/company-story/Overview.tsx:39:        <div className=\"quality-brief-links\">\r\nsrc/features/company-story/Overview.tsx:41:            <a key={code} href={'#quality-' + code} onClick={() => {\r\nsrc/features/company-story/Overview.tsx:42:              const target = document.getElementById('quality-' + code)\r\nsrc/features/company-story/Performance.tsx:38:      <span>{point.state === 'missing' ? 'No accounts · no value plotted'\r\nsrc/features/company-story/Performance.tsx:86:      <div className={isRevenue ? 'chart-area revenue-chart' : 'chart-area profit-chart'} role=\"group\"\r\nsrc/features/company-story/Performance.tsx:103:                label={{ value: p.state === 'missing' ? 'No accounts' : 'Unavailable', position: 'insideTop', fill: '#536578', fontSize: 12 }} />\r\nsrc/features/company-story/Quality.tsx:100:      if (!location.hash.startsWith('#quality-')) return\r\nsrc/features/company-story/Quality.tsx:105:    if (location.hash.startsWith('#quality-')) {\r\nsrc/features/company-story/Quality.tsx:119:      <div className=\"surface quality-panel\">\r\nsrc/features/company-story/Quality.tsx:120:        <div className=\"quality-summary\">\r\nsrc/features/company-story/Quality.tsx:122:          <span className=\"quality-review\"><TriangleAlert size={17} /> {review} need review</span>\r\nsrc/features/company-story/Quality.tsx:130:            <details className=\"quality-row\" key={issue.code + '-' + index}\r\nsrc/features/company-story/Quality.tsx:131:              id={data.issues.find(i => i.code === issue.code) === issue ? 'quality-' + issue.code : undefined}>\r\nsrc/features/company-story/Quality.tsx:133:                <span className=\"quality-code\">{issue.code}</span>\r\nsrc/features/company-story/Quality.tsx:134:                <span className=\"quality-title\">{explanation.title}</span>\r\nsrc/features/company-story/Quality.tsx:135:                <span className={'quality-status ' + issue.kind}>{status}</span>\r\nsrc/features/company-story/Quality.tsx:138:              <div className=\"quality-detail\">\r\nsrc/style.css:72:.quality-brief { display: flex; align-items: center; flex-wrap: wrap; gap: 7px 13px; margin-top: 12px; padding: 9px 3px; color: var(--muted); font-size: 13px; }\r\nsrc/style.css:73:.quality-brief-title { display: inline-flex; align-items: center; gap: 7px; color: var(--ink); font-weight: 750; }\r\nsrc/style.css:74:.quality-brief-title svg { color: var(--teal-dark); }\r\nsrc/style.css:75:.quality-brief-count { font-weight: 650; }\r\nsrc/style.css:76:.quality-brief-links { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 13px; }\r\nsrc/style.css:77:.quality-brief-links a { display: inline-flex; align-items: center; gap: 3px; color: var(--teal-dark); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }\r\nsrc/style.css:102:.revenue-chart { height: 218px; }\r\nsrc/style.css:103:.profit-chart { height: 172px; }\r\nsrc/style.css:123:.journey-panel, .quality-panel { padding: 22px 24px; }\r\n<!doctype html>\r\n<html lang=\"en\">\r\n  <head>\r\n    <meta charset=\"UTF-8\" />\r\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\r\n    <meta name=\"theme-color\" content=\"#f5f7f5\" />\r\n    <title>FileSure · Company intelligence</title>\r\n    <script type=\"module\" crossorigin src=\"/assets/index-BK-P1Jyf.js\"></script>\r\n    <link rel=\"modulepreload\" crossorigin href=\"/assets/rolldown-runtime-BLXQ4ufn.js\">\r\n    <link rel=\"modulepreload\" crossorigin href=\"/assets/charts-CGQ_ewEh.js\">\r\n    <link rel=\"stylesheet\" crossorigin href=\"/assets/index-kXdg-Eco.css\">\r\n  </head>\r\n  <body>\r\n    <div id=\"root\"></div>\r\n  </body>\r\n</html>\r\n","exit_code":0,"duration":{"secs":0,"nanos":799414600}},"started_at_ms":1798533977324,"completed_at_ms":1798533978297}}
~~~~

## Record 1372

2026-12-29T08:46:19.027Z · Output

`exec` · `call_6f8d5649356c464593d147f45a088745`

~~~~
Script completed
Wall time 1.7 seconds
Output:

~~~~

~~~~
src/features/company-story/Journey.tsx:67:                    {s.period.suspect && <span className="quality-status warning">Needs review</span>}</span>
src/features/company-story/Overview.tsx:36:      <div className="quality-brief" aria-label="Data quality summary">
src/features/company-story/Overview.tsx:37:        <span className="quality-brief-title"><ShieldCheck size={17} /> Data quality</span>
src/features/company-story/Overview.tsx:38:        <span className="quality-brief-count">{resolved} resolved · {unresolved} unresolved {unresolved === 1 ? 'concern' : 'concerns'}</span>
src/features/company-story/Overview.tsx:39:        <div className="quality-brief-links">
src/features/company-story/Overview.tsx:41:            <a key={code} href={'#quality-' + code} onClick={() => {
src/features/company-story/Overview.tsx:42:              const target = document.getElementById('quality-' + code)
src/features/company-story/Performance.tsx:38:      <span>{point.state === 'missing' ? 'No accounts · no value plotted'
src/features/company-story/Performance.tsx:86:      <div className={isRevenue ? 'chart-area revenue-chart' : 'chart-area profit-chart'} role="group"
src/features/company-story/Performance.tsx:103:                label={{ value: p.state === 'missing' ? 'No accounts' : 'Unavailable', position: 'insideTop', fill: '#536578', fontSize: 12 }} />
src/features/company-story/Quality.tsx:100:      if (!location.hash.startsWith('#quality-')) return
src/features/company-story/Quality.tsx:105:    if (location.hash.startsWith('#quality-')) {
src/features/company-story/Quality.tsx:119:      <div className="surface quality-panel">
src/features/company-story/Quality.tsx:120:        <div className="quality-summary">
src/features/company-story/Quality.tsx:122:          <span className="quality-review"><TriangleAlert size={17} /> {review} need review</span>
src/features/company-story/Quality.tsx:130:            <details className="quality-row" key={issue.code + '-' + index}
src/features/company-story/Quality.tsx:131:              id={data.issues.find(i => i.code === issue.code) === issue ? 'quality-' + issue.code : undefined}>
src/features/company-story/Quality.tsx:133:                <span className="quality-code">{issue.code}</span>
src/features/company-story/Quality.tsx:134:                <span className="quality-title">{explanation.title}</span>
src/features/company-story/Quality.tsx:135:                <span className={'quality-status ' + issue.kind}>{status}</span>
src/features/company-story/Quality.tsx:138:              <div className="quality-detail">
src/style.css:72:.quality-brief { display: flex; align-items: center; flex-wrap: wrap; gap: 7px 13px; margin-top: 12px; padding: 9px 3px; color: var(--muted); font-size: 13px; }
src/style.css:73:.quality-brief-title { display: inline-flex; align-items: center; gap: 7px; color: var(--ink); font-weight: 750; }
src/style.css:74:.quality-brief-title svg { color: var(--teal-dark); }
src/style.css:75:.quality-brief-count { font-weight: 650; }
src/style.css:76:.quality-brief-links { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 13px; }
src/style.css:77:.quality-brief-links a { display: inline-flex; align-items: center; gap: 3px; color: var(--teal-dark); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
src/style.css:102:.revenue-chart { height: 218px; }
src/style.css:103:.profit-chart { height: 172px; }
src/style.css:123:.journey-panel, .quality-panel { padding: 22px 24px; }
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#f5f7f5" />
    <title>FileSure · Company intelligence</title>
    <script type="module" crossorigin src="/assets/index-BK-P1Jyf.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/rolldown-runtime-BLXQ4ufn.js">
    <link rel="modulepreload" crossorigin href="/assets/charts-CGQ_ewEh.js">
    <link rel="stylesheet" crossorigin href="/assets/index-kXdg-Eco.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>

~~~~

## Record 1373

2026-12-29T08:46:23.516Z · Call

`wait` · `call_cfce639d190d471da17b19a10e01cb09`

~~~~
{"cell_id":"16","yield_time_ms":1000}
~~~~

## Record 1374

2026-12-29T08:46:23.559Z · Output

`wait` · `call_cfce639d190d471da17b19a10e01cb09`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
Preview GET /api/filings 200 revision 1 size 3164 exact baseline True
Preview GET /api/filings 304 revision - size 0 exact baseline False
Preview POST /api/filings 405 revision - size 0 exact baseline False

~~~~

~~~~
16899
~~~~

## Record 1375

2026-12-29T08:46:28.534Z · Call

`exec` · `call_5c800969663a4849b6c084ff2d092496`

~~~~
await eval(load("poll"))(16899)
await eval(load('r'))(`Get-Content src/features/company-story/Performance.tsx | Select-Object -First 131; Get-Content src/features/company-story/Overview.tsx | Select-Object -First 50`)

~~~~

## Record 1376

2026-12-29T08:46:33.656Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:46:33.656Z","ordinal":3767,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-8552307a-773c-4a82-881a-69a6397ba1fa","process_id":"44170","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-Content src/data/publication.ts; git status -sb; Get-ChildItem -Name .visual-check | Select-Object -First 12; python verify_data.py filings.json; npm.cmd run test:e2e"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-Content src/data/publication.ts; git status -sb; Get-ChildItem -Name .visual-check | Select-Object -First 12; python verify_data.py filings.json; npm.cmd run test:e2e"}],"source":"unified_exec_startup","status":"failed","aggregated_output":"import { z } from 'zod'\r\nimport { ingestJson } from './ingest.js'\r\nimport type { Dataset } from './types.js'\r\n\r\nexport const baselineHash = 'ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\r\nexport const maxPublicationBytes = 2 * 1024 * 1024\r\nexport const revisionSchema = z.object({\r\n  revision: z.int().positive().max(2147483647),\r\n  publishedAt: z.iso.datetime(),\r\n  digest: z.string().regex(/^[a-f0-9]{64}$/),\r\n}).refine(meta => meta.revision !== 1 || meta.digest === baselineHash)\r\nexport type Revision = z.infer<typeof revisionSchema>\r\n\r\nexport function entityTag(meta: Revision) {\r\n  return 'W/\"' + meta.revision + '-' + meta.digest + '\"'\r\n}\r\n\r\n/** Use the original text so decimal precision is checked before JSON parsing. */\r\nexport async function validatePublication(source: string, expectedDigest?: string): Promise<Dataset> {\r\n  const bytes = new TextEncoder().encode(source)\r\n  if (bytes.length > maxPublicationBytes) throw new Error('Publication exceeds 2 MiB.')\r\n  if (expectedDigest !== undefined) {\r\n    const sha = await crypto.subtle.digest('SHA-256', bytes)\r\n    const digest = Array.from(new Uint8Array(sha), b => b.toString(16).padStart(2, '0')).join('')\r\n    if (digest !== expectedDigest) throw new Error('Unexpected source digest.')\r\n  }\r\n  const result = ingestJson(source)\r\n  if (!result.ok) throw new Error(result.reason)\r\n  const data = result.data\r\n  // Preserve legitimate warnings, missing periods and resolved duplicate evidence.\r\n  if (!data.company.trim() || !data.rawCount || data.rejected.length ||\r\n    data.records.some(r => !r.filing.id.trim() || r.status === 'conflict' || r.status === 'ambiguous')) {\r\n    throw new Error('Publication contains empty, invalid, conflicting or ambiguous records.')\r\n  }\r\n  return data\r\n}\r\n## feature/versioned-filings...origin/feature/versioned-filings\nfunction-build\r\nproduction-results\r\nreview\r\nbackend-live.mjs\r\nfinancials-1440.png\r\nfinancials-390.png\r\nfixture-revised.json\r\njourney-1440.png\r\nlive-chromium.png\r\nlive-firefox.png\r\nlive-webkit.png\r\nloss-probe.mjs\r\nSource SHA-256: ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nRecords: 19 Unique IDs: 18 Primary accounts: 8\r\nForms: {'Incorporation': 1, 'Accounts': 10, 'Annual return': 3, 'Share allotment': 1, 'Loan registered': 1, 'Director left': 1, 'Director joined': 1, 'Loan repaid': 1}\r\nFY | Source | Revenue (lakh) | Profit (lakh) | Margin (%) | YoY revenue (%; suspect marked)\r\n2016-17 | S1014 | 18.4000 | -3.1000 | -16.8478 | �\r\n2017-18 | S1042 | 96.4000 | 4.1000 | 4.2531 | 423.9130\r\n2018-19 | S1081 | 214.7000 | 18.2000 | 8.4769 | 122.7178\r\n2019-20 | S1129 | 198.3000 | -22.6000 | -11.3969 | -7.6386\r\n2020-21 | MISSING | � | � | � | �\r\n2021-22 | S1171 | 412.9000 | 29.8000 | 7.2172 | �\r\n2022-23 | S1204 | 638.0000 | 54.0000 | 8.4639 | 54.5168\r\n2023-24 | S1239 | 8.9100 | 0.7700 | 8.6420 | -98.6034 (flagged)\r\n2024-25 | S1266 | 1124.6000 | 102.3000 | 9.0966 | 12521.7733 (flagged)\r\nLoan chronology conflict: 2019-06-30 < 2020-01-20\r\nOriginal source is not ordered by filing date.\r\nAll source-specific audit checks passed.\r\n\n> filesure-company-story@0.1.0 test:e2e\n> playwright test\n\n[WebServer] (node:35148) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n[WebServer] (node:15280) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n\nRunning 24 tests using 3 workers\n\n(node:34428) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:32320) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:4160) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x   1 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 360px (2ms)\n  x   2 tests\\e2e\\accessibility.spec.ts:4:1 › company profile has no automatically detected WCAG A or AA violations (2ms)\n  x   3 tests\\e2e\\sync.spec.ts:21:1 › polls for a new publication without reloading and pins source evidence to the visible revision (1ms)\n(node:14720) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:34588) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x   4 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 390px (2ms)\n  x   5 tests\\e2e\\accessibility.spec.ts:11:1 › expanded quality evidence remains accessible on mobile (3ms)\n(node:32940) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:43796) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x   6 tests\\e2e\\sync.spec.ts:44:1 › keeps the last good publication during failed sync and recovers on reconnect (2ms)\n  x   7 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 768px (2ms)\n(node:26588) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:33484) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x   8 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1024px (1ms)\n  x   9 tests\\e2e\\sync.spec.ts:73:1 › labels the original fallback on a phone and automatically switches back to published data (1ms)\n(node:21348) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  10 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1440px (3ms)\n(node:9032) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:20116) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  11 tests\\e2e\\sync.spec.ts:91:1 › shows loading, handles both sources failing, then retries successfully (2ms)\n  x  12 tests\\e2e\\company-story.spec.ts:20:1 › financial table exposes the gap, signed losses and withheld comparisons (1ms)\n(node:33268) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  13 tests\\e2e\\company-story.spec.ts:31:1 › navigation and quality evidence work with keyboard controls (2ms)\n(node:35836) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  14 tests\\e2e\\company-story.spec.ts:45:1 › revised and superseded accounts remain accessible in the journey (1ms)\n(node:25236) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  15 tests\\e2e\\company-story.spec.ts:55:1 › chart tooltip exposes reported values and review status (1ms)\n(node:39572) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  16 tests\\e2e\\company-story.spec.ts:69:1 › overview links open the relevant quality evidence and navigation follows the page (1ms)\n(node:27764) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  17 tests\\e2e\\company-story.spec.ts:91:1 › direct links open and position quality findings below the sticky header (1ms)\n(node:14512) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  18 tests\\e2e\\company-story.spec.ts:102:1 › magnitude evidence includes the flagged filing and neighboring accounts (1ms)\n(node:40392) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  19 tests\\e2e\\company-story.spec.ts:113:1 › charts label missing accounts and flagged amounts without changing their scale (1ms)\n(node:9984) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  20 tests\\e2e\\company-story.spec.ts:121:1 › chart keyboard navigation announces missing and flagged periods (2ms)\n(node:44172) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  21 tests\\e2e\\company-story.spec.ts:131:1 › shows an error when the source cannot be loaded (1ms)\n(node:46756) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  22 tests\\e2e\\company-story.spec.ts:138:1 › shows a meaningful empty state for an empty source (1ms)\n(node:29024) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  23 tests\\e2e\\company-story.spec.ts:145:1 › keeps valid records visible alongside invalid and long input (1ms)\n(node:47040) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  x  24 tests\\e2e\\company-story.spec.ts:160:1 › progressively reveals large filing lists (2ms)\n\n\n  1) tests\\e2e\\accessibility.spec.ts:4:1 › company profile has no automatically detected WCAG A or AA violations \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\accessibility-company-prof-787d6-ted-WCAG-A-or-AA-violations\\error-context.md\n\n  2) tests\\e2e\\accessibility.spec.ts:11:1 › expanded quality evidence remains accessible on mobile ─\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\accessibility-expanded-qua-6679d-emains-accessible-on-mobile\\error-context.md\n\n  3) tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 360px ─────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-renders-the--d269e-y-without-overflow-at-360px\\error-context.md\n\n  4) tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 390px ─────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-renders-the--86224-y-without-overflow-at-390px\\error-context.md\n\n  5) tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 768px ─────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-renders-the--52821-y-without-overflow-at-768px\\error-context.md\n\n  6) tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1024px ────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-renders-the--1773f--without-overflow-at-1024px\\error-context.md\n\n  7) tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1440px ────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-renders-the--488c6--without-overflow-at-1440px\\error-context.md\n\n  8) tests\\e2e\\company-story.spec.ts:20:1 › financial table exposes the gap, signed losses and withheld comparisons \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-financial-ta-ca92a-es-and-withheld-comparisons\\error-context.md\n\n  9) tests\\e2e\\company-story.spec.ts:31:1 › navigation and quality evidence work with keyboard controls \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-navigation-a-7d444-work-with-keyboard-controls\\error-context.md\n\n  10) tests\\e2e\\company-story.spec.ts:45:1 › revised and superseded accounts remain accessible in the journey \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-revised-and--ecd11-n-accessible-in-the-journey\\error-context.md\n\n  11) tests\\e2e\\company-story.spec.ts:55:1 › chart tooltip exposes reported values and review status \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-chart-toolti-64d9f-ed-values-and-review-status\\error-context.md\n\n  12) tests\\e2e\\company-story.spec.ts:69:1 › overview links open the relevant quality evidence and navigation follows the page \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-overview-lin-08ff1-navigation-follows-the-page\\error-context.md\n\n  13) tests\\e2e\\company-story.spec.ts:91:1 › direct links open and position quality findings below the sticky header \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-direct-links-d7522-ngs-below-the-sticky-header\\error-context.md\n\n  14) tests\\e2e\\company-story.spec.ts:102:1 › magnitude evidence includes the flagged filing and neighboring accounts \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-magnitude-ev-31fe3-ng-and-neighboring-accounts\\error-context.md\n\n  15) tests\\e2e\\company-story.spec.ts:113:1 › charts label missing accounts and flagged amounts without changing their scale \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-charts-label-5dcfa-ithout-changing-their-scale\\error-context.md\n\n  16) tests\\e2e\\company-story.spec.ts:121:1 › chart keyboard navigation announces missing and flagged periods \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-chart-keyboa-d716f-missing-and-flagged-periods\\error-context.md\n\n  17) tests\\e2e\\company-story.spec.ts:131:1 › shows an error when the source cannot be loaded ──────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-shows-an-err-dc2b0-the-source-cannot-be-loaded\\error-context.md\n\n  18) tests\\e2e\\company-story.spec.ts:138:1 › shows a meaningful empty state for an empty source ───\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-shows-a-mean-fa877-y-state-for-an-empty-source\\error-context.md\n\n  19) tests\\e2e\\company-story.spec.ts:145:1 › keeps valid records visible alongside invalid and long input \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-keeps-valid--8113d-side-invalid-and-long-input\\error-context.md\n\n  20) tests\\e2e\\company-story.spec.ts:160:1 › progressively reveals large filing lists ─────────────\n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\company-story-progressively-reveals-large-filing-lists\\error-context.md\n\n  21) tests\\e2e\\sync.spec.ts:21:1 › polls for a new publication without reloading and pins source evidence to the visible revision \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\sync-polls-for-a-new-publi-1d03c-nce-to-the-visible-revision\\error-context.md\n\n  22) tests\\e2e\\sync.spec.ts:44:1 › keeps the last good publication during failed sync and recovers on reconnect \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\sync-keeps-the-last-good-p-02fbb-c-and-recovers-on-reconnect\\error-context.md\n\n  23) tests\\e2e\\sync.spec.ts:73:1 › labels the original fallback on a phone and automatically switches back to published data \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\sync-labels-the-original-f-0e250-ches-back-to-published-data\\error-context.md\n\n  24) tests\\e2e\\sync.spec.ts:91:1 › shows loading, handles both sources failing, then retries successfully \n\n    Error: browserType.launch: Executable doesn't exist at C:\\Users\\MAKRAND\\AppData\\Local\\Packages\\openai.codex_2p2nqsd0c76g0\\AC\\#!sandbox.{7a8a9d89-bce4-4065-a546-ce80ff767f46}\\ms-playwright\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe\n    ╔════════════════════════════════════════════════════════════╗\n    ║ Looks like Playwright was just installed or updated.       ║\n    ║ Please run the following command to download new browsers: ║\n    ║                                                            ║\n    ║     npx playwright install                                 ║\n    ║                                                            ║\n    ║ <3 Playwright Team                                         ║\n    ╚════════════════════════════════════════════════════════════╝\n\n    Error Context: test-results\\sync-shows-loading-handles-47e56-g-then-retries-successfully\\error-context.md\n\n  24 failed\n    tests\\e2e\\accessibility.spec.ts:4:1 › company profile has no automatically detected WCAG A or AA violations \n    tests\\e2e\\accessibility.spec.ts:11:1 › expanded quality evidence remains accessible on mobile ──\n    tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 360px ──────\n    tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 390px ──────\n    tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 768px ──────\n    tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1024px ─────\n    tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1440px ─────\n    tests\\e2e\\company-story.spec.ts:20:1 › financial table exposes the gap, signed losses and withheld comparisons \n    tests\\e2e\\company-story.spec.ts:31:1 › navigation and quality evidence work with keyboard controls \n    tests\\e2e\\company-story.spec.ts:45:1 › revised and superseded accounts remain accessible in the journey \n    tests\\e2e\\company-story.spec.ts:55:1 › chart tooltip exposes reported values and review status ─\n    tests\\e2e\\company-story.spec.ts:69:1 › overview links open the relevant quality evidence and navigation follows the page \n    tests\\e2e\\company-story.spec.ts:91:1 › direct links open and position quality findings below the sticky header \n    tests\\e2e\\company-story.spec.ts:102:1 › magnitude evidence includes the flagged filing and neighboring accounts \n    tests\\e2e\\company-story.spec.ts:113:1 › charts label missing accounts and flagged amounts without changing their scale \n    tests\\e2e\\company-story.spec.ts:121:1 › chart keyboard navigation announces missing and flagged periods \n    tests\\e2e\\company-story.spec.ts:131:1 › shows an error when the source cannot be loaded ────────\n    tests\\e2e\\company-story.spec.ts:138:1 › shows a meaningful empty state for an empty source ─────\n    tests\\e2e\\company-story.spec.ts:145:1 › keeps valid records visible alongside invalid and long input \n    tests\\e2e\\company-story.spec.ts:160:1 › progressively reveals large filing lists ───────────────\n    tests\\e2e\\sync.spec.ts:21:1 › polls for a new publication without reloading and pins source evidence to the visible revision \n    tests\\e2e\\sync.spec.ts:44:1 › keeps the last good publication during failed sync and recovers on reconnect \n    tests\\e2e\\sync.spec.ts:73:1 › labels the original fallback on a phone and automatically switches back to published data \n    tests\\e2e\\sync.spec.ts:91:1 › shows loading, handles both sources failing, then retries successfully \n","exit_code":1,"duration":{"secs":460,"nanos":338039100}},"started_at_ms":1798533533129,"completed_at_ms":1798533993656}}
~~~~

## Record 1377

2026-12-29T08:46:34.699Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:46:34.699Z","ordinal":3768,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-8e32c0f5-411d-4188-a67b-f1469fe08913","process_id":"82866","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-Content src/features/company-story/Performance.tsx | Select-Object -First 131; Get-Content src/features/company-story/Overview.tsx | Select-Object -First 50"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-Content src/features/company-story/Performance.tsx | Select-Object -First 131; Get-Content src/features/company-story/Overview.tsx | Select-Object -First 50"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"import { useEffect, useState } from 'react'\r\nimport { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'\r\nimport { ArrowUpRight, CircleAlert, Table2, TriangleAlert } from 'lucide-react'\r\nimport type { Dataset } from '../../data/types'\r\nimport { financialStory } from '../../lib/financials'\r\nimport { formatLakh, formatPercent } from '../../lib/format'\r\nimport { displayYear, shortYear } from './format'\r\nimport { Evidence } from './Evidence'\r\n\r\ntype Story = ReturnType<typeof financialStory>\r\ntype Point = { year: string; revenue: number | null; profit: number | null; suspect: boolean; state: string }\r\ntype TickProps = { x?: number; y?: number; payload?: { value: string } }\r\ntype Metric = 'revenue' | 'profit'\r\nconst teal = '#168477'\r\nconst blue = '#506e9e'\r\nconst amber = '#c38627'\r\nconst red = '#b65048'\r\n\r\nfunction useCompactChart() {\r\n  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 639px)').matches)\r\n  useEffect(() => {\r\n    const media = window.matchMedia('(max-width: 639px)')\r\n    const update = () => setCompact(media.matches)\r\n    media.addEventListener('change', update)\r\n    return () => media.removeEventListener('change', update)\r\n  }, [])\r\n  return compact\r\n}\r\n\r\nfunction ChartTooltip({ active, payload, label, metric, points }: {\r\n  active?: boolean; payload?: readonly { payload?: Point }[]; label?: string | number; metric: Metric; points: Point[]\r\n}) {\r\n  const point = payload?.[0]?.payload ?? points.find(p => p.year === label)\r\n  if (!active || !point) return null\r\n  return (\r\n    <div className=\"chart-tooltip\" role=\"status\" aria-live=\"polite\">\r\n      <strong>FY {displayYear(point.year)}</strong>\r\n      <span>{point.state === 'missing' ? 'No accounts · no value plotted'\r\n        : point[metric] === null ? 'Account unavailable · no value plotted'\r\n        : (metric === 'revenue' ? 'Revenue' : 'Reported profit') + ' · ' + formatLakh(point[metric])}</span>\r\n      {point.suspect && <span className=\"tooltip-warning\">As reported · needs review</span>}\r\n    </div>\r\n  )\r\n}\r\n\r\nfunction CompactYearTick({ x = 0, y = 0, payload, ticks, points }: TickProps & { ticks: string[]; points: Point[] }) {\r\n  if (!payload) return null\r\n  const index = ticks.indexOf(payload.value)\r\n  const previous = ticks[index - 1]\r\n  const adjacent = previous !== undefined &&\r\n    points.findIndex(p => p.year === payload.value) - points.findIndex(p => p.year === previous) < 2\r\n  return <text x={x} y={y + (adjacent ? 27 : 13)} textAnchor=\"middle\" fill=\"#526276\" fontSize={12}>\r\n    {shortYear(payload.value)}\r\n  </text>\r\n}\r\n\r\nfunction FinancialChart({ points, metric, compact }: { points: Point[]; metric: Metric; compact: boolean }) {\r\n  const isRevenue = metric === 'revenue'\r\n  const maxTicks = compact ? 5 : 12\r\n  const stride = Math.max(1, Math.ceil((points.length - 1) / (maxTicks - 1)))\r\n  const ticks = points.length > maxTicks\r\n    ? points.filter((_, i) => i % stride === 0 || i === points.length - 1).map(p => p.year)\r\n    : undefined\r\n  if (compact && ticks) {\r\n    for (const point of points.filter(p => p.suspect)) {\r\n      if (ticks.includes(point.year)) continue\r\n      const position = points.indexOf(point)\r\n      let nearest = -1\r\n      let distance = Infinity\r\n      for (let i = 1; i < ticks.length - 1; i++) {\r\n        const candidate = points.findIndex(p => p.year === ticks[i])\r\n        if (points[candidate]?.state !== 'available' || points[candidate]?.suspect) continue\r\n        if (Math.abs(candidate - position) < distance) {\r\n          nearest = i\r\n          distance = Math.abs(candidate - position)\r\n        }\r\n      }\r\n      if (nearest !== -1) ticks[nearest] = point.year\r\n    }\r\n  }\r\n  return (\r\n    <div className=\"chart-block\">\r\n      <div className=\"chart-label\"><span className={'series-dot ' + (isRevenue ? 'revenue' : 'profit')} />\r\n        <h3>{isRevenue ? 'Revenue' : 'Reported profit / loss'}</h3><span>INR lakh</span>\r\n      </div>\r\n      <div className={isRevenue ? 'chart-area revenue-chart' : 'chart-area profit-chart'} role=\"group\"\r\n        aria-label={isRevenue ? 'Revenue by financial year, in INR lakh' : 'Reported profit and loss by financial year, in INR lakh'}>\r\n        <ResponsiveContainer width=\"100%\" height=\"100%\" minWidth={0}>\r\n          <BarChart data={points} margin={{ top: 24, right: 12, left: 0, bottom: 0 }} accessibilityLayer\r\n            aria-label={isRevenue ? 'Revenue by financial year' : 'Reported profit and loss by financial year'}>\r\n            <CartesianGrid vertical={false} stroke=\"#e3e9e7\" strokeDasharray=\"3 4\" />\r\n            <XAxis dataKey=\"year\" axisLine={{ stroke: '#d8e1df' }} tickLine={false}\r\n              tick={isRevenue ? false : compact\r\n                ? <CompactYearTick ticks={ticks ?? points.map(p => p.year)} points={points} />\r\n                : { fill: '#526276', fontSize: 13 }}\r\n              height={isRevenue ? 8 : compact ? 46 : 30} interval={0} {...(ticks ? { ticks } : {})}\r\n              tickFormatter={value => compact ? shortYear(String(value)) : displayYear(String(value))} />\r\n            <YAxis width={compact ? 46 : 62} tickLine={false} axisLine={false} tick={{ fill: '#536578', fontSize: 12 }}\r\n              tickFormatter={value => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(Number(value))} />\r\n            <Tooltip content={<ChartTooltip metric={metric} points={points} />} filterNull={false} cursor={{ fill: '#eaf3f0' }} />\r\n            {points.filter(p => p.state !== 'available').map(p => (\r\n              <ReferenceLine key={p.year} x={p.year} stroke=\"#849698\" strokeDasharray=\"4 4\" pointerEvents=\"none\"\r\n                label={{ value: p.state === 'missing' ? 'No accounts' : 'Unavailable', position: 'insideTop', fill: '#536578', fontSize: 12 }} />\r\n            ))}\r\n            {points.filter(p => p.suspect).map(p => (\r\n              <ReferenceLine key={p.year} x={p.year} stroke=\"#c38627\" strokeDasharray=\"3 4\" pointerEvents=\"none\"\r\n                label={{ value: 'Review', position: 'insideTop', fill: '#855309', fontSize: 12 }} />\r\n            ))}\r\n            <ReferenceLine y={0} stroke=\"#9daeb0\" pointerEvents=\"none\" />\r\n            <Bar dataKey={metric} maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false}>\r\n              {points.map(p => <Cell key={p.year} fill={p.suspect ? amber : isRevenue ? teal : (p.profit ?? 0) < 0 ? red : blue} />)}\r\n            </Bar>\r\n          </BarChart>\r\n        </ResponsiveContainer>\r\n      </div>\r\n    </div>\r\n  )\r\n}\r\n\r\nexport function Performance({ data, story }: { data: Dataset; story: Story }) {\r\n  const compact = useCompactChart()\r\n  const points: Point[] = story.map(s => ({\r\n    year: s.period.year, revenue: s.revenue, profit: s.profit, suspect: s.period.suspect, state: s.period.state,\r\n  }))\r\n  const suspectYears = points.filter(p => p.suspect).map(p => 'FY ' + displayYear(p.year))\r\n  const hasSuspect = suspectYears.length > 0\r\n  const hasGap = points.some(p => p.state !== 'available')\r\n  return (\r\n    <section id=\"performance\" className=\"story-section\">\r\n      <div className=\"section-heading\">\r\n        <div><span className=\"eyebrow\">01 / Financials</span><h2>Financial performance</h2>\r\nimport { ArrowUpRight, CalendarRange, CircleHelp, IndianRupee, Layers3, Percent, ShieldCheck, Wallet } from 'lucide-react'\r\nimport type { Dataset } from '../../data/types'\r\nimport { financialOverview, latestSnapshot } from '../../lib/financials'\r\nimport { formatAmount, formatPercent } from '../../lib/format'\r\nimport { displayYear } from './format'\r\n\r\nexport function Overview({ data, children }: { data: Dataset; children?: React.ReactNode }) {\r\n  const snapshot = latestSnapshot(data.periods)\r\n  const first = data.periods[0]\r\n  const last = data.periods[data.periods.length - 1]\r\n  const available = data.periods.filter(p => p.state === 'available').length\r\n  const resolved = data.issues.filter(i => i.kind === 'resolved').length\r\n  const unresolved = data.issues.filter(i => i.kind === 'warning' || i.kind === 'error').length\r\n  const concerns = ([\r\n    ['DQ-04', 'Missing accounts'], ['DQ-06', 'Possible loan date conflict'], ['DQ-07', 'Unusual figures'],\r\n  ] as const).filter(([code]) => data.issues.some(i => i.code === code))\r\n  const metrics = [\r\n    { label: 'Reported revenue', value: snapshot?.revenue ?? null, money: true, icon: IndianRupee },\r\n    { label: 'Reported profit', value: snapshot?.profit ?? null, money: true, icon: Wallet },\r\n    { label: 'Reported profit margin', value: snapshot?.margin.value ?? null, money: false, icon: Percent },\r\n  ]\r\n  return (\r\n    <section id=\"overview\" className=\"overview\">\r\n      <div className=\"eyebrow-row\">\r\n        <span className=\"eyebrow\"><span className=\"eyebrow-line\" /> Company profile</span>\r\n        <span className=\"fiction-label\"><CircleHelp size={14} /> Fictional company &amp; data</span>\r\n      </div>\r\n      <h1>{data.company}</h1>\r\n      {snapshot?.period.suspect && <p className=\"inline-warning\">Latest figures are as reported and need review.</p>}\r\n      <p className=\"overview-summary\">{financialOverview(data.periods)}</p>\r\n      <div className=\"profile-meta\">\r\n        {first && last && <span><CalendarRange size={16} /> FY {displayYear(first.year)} to {displayYear(last.year)}</span>}\r\n        <span><Layers3 size={16} /> {available} of {data.periods.length} financial years available</span>\r\n      </div>\r\n      {children}\r\n      <div className=\"quality-brief\" aria-label=\"Data quality summary\">\r\n        <span className=\"quality-brief-title\"><ShieldCheck size={17} /> Data quality</span>\r\n        <span className=\"quality-brief-count\">{resolved} resolved · {unresolved} unresolved {unresolved === 1 ? 'concern' : 'concerns'}</span>\r\n        <div className=\"quality-brief-links\">\r\n          {concerns.map(([code, label]) => (\r\n            <a key={code} href={'#quality-' + code} onClick={() => {\r\n              const target = document.getElementById('quality-' + code)\r\n              if (target instanceof HTMLDetailsElement) target.open = true\r\n            }}>{label} <ArrowUpRight size={13} /></a>\r\n          ))}\r\n          <a href=\"#quality\">All findings <ArrowUpRight size={13} /></a>\r\n        </div>\r\n      </div>\r\n      <div className=\"metrics-panel\" aria-label=\"Latest reported financial metrics\">\r\n        {metrics.map(({ label, value, money, icon: Icon }) => (\r\n","exit_code":0,"duration":{"secs":0,"nanos":950569800}},"started_at_ms":1798533993579,"completed_at_ms":1798533994699}}
~~~~

## Record 1378

2026-12-29T08:46:35.362Z · Output

`exec` · `call_5c800969663a4849b6c084ff2d092496`

~~~~
Script completed
Wall time 6.8 seconds
Output:

~~~~

~~~~
{"chunk_id":"e60c91","wall_time_seconds":5.0126998,"session_id":16899,"original_token_count":108,"output":"Allow GET True\r\nPreview PATCH /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nPreview PUT /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nPreview DELETE /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nReader verified revision 1 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\n\n> filesure-company-story@0.1.0 test:e2e\n> playwright test\n\n"}
~~~~

~~~~
import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowUpRight, CircleAlert, Table2, TriangleAlert } from 'lucide-react'
import type { Dataset } from '../../data/types'
import { financialStory } from '../../lib/financials'
import { formatLakh, formatPercent } from '../../lib/format'
import { displayYear, shortYear } from './format'
import { Evidence } from './Evidence'

type Story = ReturnType<typeof financialStory>
type Point = { year: string; revenue: number | null; profit: number | null; suspect: boolean; state: string }
type TickProps = { x?: number; y?: number; payload?: { value: string } }
type Metric = 'revenue' | 'profit'
const teal = '#168477'
const blue = '#506e9e'
const amber = '#c38627'
const red = '#b65048'

function useCompactChart() {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)')
    const update = () => setCompact(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return compact
}

function ChartTooltip({ active, payload, label, metric, points }: {
  active?: boolean; payload?: readonly { payload?: Point }[]; label?: string | number; metric: Metric; points: Point[]
}) {
  const point = payload?.[0]?.payload ?? points.find(p => p.year === label)
  if (!active || !point) return null
  return (
    <div className="chart-tooltip" role="status" aria-live="polite">
      <strong>FY {displayYear(point.year)}</strong>
      <span>{point.state === 'missing' ? 'No accounts · no value plotted'
        : point[metric] === null ? 'Account unavailable · no value plotted'
        : (metric === 'revenue' ? 'Revenue' : 'Reported profit') + ' · ' + formatLakh(point[metric])}</span>
      {point.suspect && <span className="tooltip-warning">As reported · needs review</span>}
    </div>
  )
}

function CompactYearTick({ x = 0, y = 0, payload, ticks, points }: TickProps & { ticks: string[]; points: Point[] }) {
  if (!payload) return null
  const index = ticks.indexOf(payload.value)
  const previous = ticks[index - 1]
  const adjacent = previous !== undefined &&
    points.findIndex(p => p.year === payload.value) - points.findIndex(p => p.year === previous) < 2
  return <text x={x} y={y + (adjacent ? 27 : 13)} textAnchor="middle" fill="#526276" fontSize={12}>
    {shortYear(payload.value)}
  </text>
}

function FinancialChart({ points, metric, compact }: { points: Point[]; metric: Metric; compact: boolean }) {
  const isRevenue = metric === 'revenue'
  const maxTicks = compact ? 5 : 12
  const stride = Math.max(1, Math.ceil((points.length - 1) / (maxTicks - 1)))
  const ticks = points.length > maxTicks
    ? points.filter((_, i) => i % stride === 0 || i === points.length - 1).map(p => p.year)
    : undefined
  if (compact && ticks) {
    for (const point of points.filter(p => p.suspect)) {
      if (ticks.includes(point.year)) continue
      const position = points.indexOf(point)
      let nearest = -1
      let distance = Infinity
      for (let i = 1; i < ticks.length - 1; i++) {
        const candidate = points.findIndex(p => p.year === ticks[i])
        if (points[candidate]?.state !== 'available' || points[candidate]?.suspect) continue
        if (Math.abs(candidate - position) < distance) {
          nearest = i
          distance = Math.abs(candidate - position)
        }
      }
      if (nearest !== -1) ticks[nearest] = point.year
    }
  }
  return (
    <div className="chart-block">
      <div className="chart-label"><span className={'series-dot ' + (isRevenue ? 'revenue' : 'profit')} />
        <h3>{isRevenue ? 'Revenue' : 'Reported profit / loss'}</h3><span>INR lakh</span>
      </div>
      <div className={isRevenue ? 'chart-area revenue-chart' : 'chart-area profit-chart'} role="group"
        aria-label={isRevenue ? 'Revenue by financial year, in INR lakh' : 'Reported profit and loss by financial year, in INR lakh'}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={points} margin={{ top: 24, right: 12, left: 0, bottom: 0 }} accessibilityLayer
            aria-label={isRevenue ? 'Revenue by financial year' : 'Reported profit and loss by financial year'}>
            <CartesianGrid vertical={false} stroke="#e3e9e7" strokeDasharray="3 4" />
            <XAxis dataKey="year" axisLine={{ stroke: '#d8e1df' }} tickLine={false}
              tick={isRevenue ? false : compact
                ? <CompactYearTick ticks={ticks ?? points.map(p => p.year)} points={points} />
                : { fill: '#526276', fontSize: 13 }}
              height={isRevenue ? 8 : compact ? 46 : 30} interval={0} {...(ticks ? { ticks } : {})}
              tickFormatter={value => compact ? shortYear(String(value)) : displayYear(String(value))} />
            <YAxis width={compact ? 46 : 62} tickLine={false} axisLine={false} tick={{ fill: '#536578', fontSize: 12 }}
              tickFormatter={value => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(Number(value))} />
            <Tooltip content={<ChartTooltip metric={metric} points={points} />} filterNull={false} cursor={{ fill: '#eaf3f0' }} />
            {points.filter(p => p.state !== 'available').map(p => (
              <ReferenceLine key={p.year} x={p.year} stroke="#849698" strokeDasharray="4 4" pointerEvents="none"
                label={{ value: p.state === 'missing' ? 'No accounts' : 'Unavailable', position: 'insideTop', fill: '#536578', fontSize: 12 }} />
            ))}
            {points.filter(p => p.suspect).map(p => (
              <ReferenceLine key={p.year} x={p.year} stroke="#c38627" strokeDasharray="3 4" pointerEvents="none"
                label={{ value: 'Review', position: 'insideTop', fill: '#855309', fontSize: 12 }} />
            ))}
            <ReferenceLine y={0} stroke="#9daeb0" pointerEvents="none" />
            <Bar dataKey={metric} maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {points.map(p => <Cell key={p.year} fill={p.suspect ? amber : isRevenue ? teal : (p.profit ?? 0) < 0 ? red : blue} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function Performance({ data, story }: { data: Dataset; story: Story }) {
  const compact = useCompactChart()
  const points: Point[] = story.map(s => ({
    year: s.period.year, revenue: s.revenue, profit: s.profit, suspect: s.period.suspect, state: s.period.state,
  }))
  const suspectYears = points.filter(p => p.suspect).map(p => 'FY ' + displayYear(p.year))
  const hasSuspect = suspectYears.length > 0
  const hasGap = points.some(p => p.state !== 'available')
  return (
    <section id="performance" className="story-section">
      <div className="section-heading">
        <div><span className="eyebrow">01 / Financials</span><h2>Financial performance</h2>
import { ArrowUpRight, CalendarRange, CircleHelp, IndianRupee, Layers3, Percent, ShieldCheck, Wallet } from 'lucide-react'
import type { Dataset } from '../../data/types'
import { financialOverview, latestSnapshot } from '../../lib/financials'
import { formatAmount, formatPercent } from '../../lib/format'
import { displayYear } from './format'

export function Overview({ data, children }: { data: Dataset; children?: React.ReactNode }) {
  const snapshot = latestSnapshot(data.periods)
  const first = data.periods[0]
  const last = data.periods[data.periods.length - 1]
  const available = data.periods.filter(p => p.state === 'available').length
  const resolved = data.issues.filter(i => i.kind === 'resolved').length
  const unresolved = data.issues.filter(i => i.kind === 'warning' || i.kind === 'error').length
  const concerns = ([
    ['DQ-04', 'Missing accounts'], ['DQ-06', 'Possible loan date conflict'], ['DQ-07', 'Unusual figures'],
  ] as const).filter(([code]) => data.issues.some(i => i.code === code))
  const metrics = [
    { label: 'Reported revenue', value: snapshot?.revenue ?? null, money: true, icon: IndianRupee },
    { label: 'Reported profit', value: snapshot?.profit ?? null, money: true, icon: Wallet },
    { label: 'Reported profit margin', value: snapshot?.margin.value ?? null, money: false, icon: Percent },
  ]
  return (
    <section id="overview" className="overview">
      <div className="eyebrow-row">
        <span className="eyebrow"><span className="eyebrow-line" /> Company profile</span>
        <span className="fiction-label"><CircleHelp size={14} /> Fictional company &amp; data</span>
      </div>
      <h1>{data.company}</h1>
      {snapshot?.period.suspect && <p className="inline-warning">Latest figures are as reported and need review.</p>}
      <p className="overview-summary">{financialOverview(data.periods)}</p>
      <div className="profile-meta">
        {first && last && <span><CalendarRange size={16} /> FY {displayYear(first.year)} to {displayYear(last.year)}</span>}
        <span><Layers3 size={16} /> {available} of {data.periods.length} financial years available</span>
      </div>
      {children}
      <div className="quality-brief" aria-label="Data quality summary">
        <span className="quality-brief-title"><ShieldCheck size={17} /> Data quality</span>
        <span className="quality-brief-count">{resolved} resolved · {unresolved} unresolved {unresolved === 1 ? 'concern' : 'concerns'}</span>
        <div className="quality-brief-links">
          {concerns.map(([code, label]) => (
            <a key={code} href={'#quality-' + code} onClick={() => {
              const target = document.getElementById('quality-' + code)
              if (target instanceof HTMLDetailsElement) target.open = true
            }}>{label} <ArrowUpRight size={13} /></a>
          ))}
          <a href="#quality">All findings <ArrowUpRight size={13} /></a>
        </div>
      </div>
      <div className="metrics-panel" aria-label="Latest reported financial metrics">
        {metrics.map(({ label, value, money, icon: Icon }) => (

~~~~

## Record 1379

2026-12-29T08:46:39.587Z · Call

`exec` · `call_79fa1c332f9e48b39add396c00be4391`

~~~~
await eval(load('poll'))(16899);text((await tools.write_stdin({session_id:44170,chars:'',max_output_tokens:100})).exit_code)

~~~~

## Record 1380

2026-12-29T08:46:44.619Z · Output

`exec` · `call_79fa1c332f9e48b39add396c00be4391`

~~~~
Script completed
Wall time 5.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"d7c872","wall_time_seconds":5.0053524,"session_id":16899,"original_token_count":738,"output":"[WebServer] (node:29392) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n[WebServer] (node:23220) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n\nRunning 24 tests using 3 workers\n\n(node:4396) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:41904) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:21680) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  ok  1 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 360px (941ms)\n  ok  3 tests\\e2e\\sync.spec.ts:21:1 › polls for a new publication without reloading and pins source evidence to the visible revision (1.2s)\n  ok  4 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 390px (388ms)\n  ok  2 tests\\e2e\\accessibility.spec.ts:4:1 › company profile has no automatically detected WCAG A or AA violations (1.6s)\n  ok  6 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 768px (389ms)\n  ok  5 tests\\e2e\\sync.spec.ts:44:1 › keeps the last good publication during failed sync and recovers on reconnect (601ms)\n  ok  8 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1024px (363ms)\n  ok  9 tests\\e2e\\sync.spec.ts:73:1 › labels the original fallback on a phone and automatically switches back to published data (443ms)\n  ok 10 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1440px (326ms)\n  ok 11 tests\\e2e\\sync.spec.ts:91:1 › shows loading, handles both sources failing, then retries successfully (463ms)\n  ok 12 tests\\e2e\\company-story.spec.ts:20:1 › financial table exposes the gap, signed losses and withheld comparisons (361ms)\n  ok  7 tests\\e2e\\accessibility.spec.ts:11:1 › expanded quality evidence remains accessible on mobile (2.3s)\n  ok 13 tests\\e2e\\company-story.spec.ts:31:1 › navigation and quality evidence work with keyboard controls (1.3s)\n  ok 14 tests\\e2e\\company-story.spec.ts:45:1 › revised and superseded accounts remain accessible in the journey (1.2s)\n  ok 15 tests\\e2e\\company-story.spec.ts:55:1 › chart tooltip exposes reported values and review status (310ms)\n  ok 16 tests\\e2e\\company-story.spec.ts:69:1 › overview links open the relevant quality evidence and navigation follows the page (657ms)\n  ok 17 tests\\e2e\\company-story.spec.ts:91:1 › direct links open and position quality findings below the sticky header (297ms)\n"}
~~~~

~~~~
1
~~~~

## Record 1381

2026-12-29T08:46:48.316Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:46:48.316Z","ordinal":3781,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-88577d20-c81d-4fb9-b359-46fdbc713aa5","process_id":"16899","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',path,'--deployment',preview,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\nstatus,h,b=call()\nassert status==200 and b==base and h['x-filings-sha256']==hashlib.sha256(base).hexdigest()\nassert call(etag=h['etag'])[0]==304\nfor method in ('POST','PATCH','PUT','DELETE'):\n    status,headers,body=call(method=method)\n    print('Allow GET',headers.get('allow')=='GET')\n    assert status==405 and headers.get('allow')=='GET'\nassert current()[2].encode()==base\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\n$old=Get-CimInstance Win32_Process -Filter 'ProcessId=15280'\nif ($old.Name -eq 'node.exe' -and $old.CommandLine -match 'vite.*preview.*4173' -and $old.CommandLine -match 'FileSure Assessment'){Stop-Process -Id 15280}\nnpm.cmd run test:e2e"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',path,'--deployment',preview,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\nstatus,h,b=call()\nassert status==200 and b==base and h['x-filings-sha256']==hashlib.sha256(base).hexdigest()\nassert call(etag=h['etag'])[0]==304\nfor method in ('POST','PATCH','PUT','DELETE'):\n    status,headers,body=call(method=method)\n    print('Allow GET',headers.get('allow')=='GET')\n    assert status==405 and headers.get('allow')=='GET'\nassert current()[2].encode()==base\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\n$old=Get-CimInstance Win32_Process -Filter 'ProcessId=15280'\nif ($old.Name -eq 'node.exe' -and $old.CommandLine -match 'vite.*preview.*4173' -and $old.CommandLine -match 'FileSure Assessment'){Stop-Process -Id 15280}\nnpm.cmd run test:e2e"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"Preview GET /api/filings 200 revision 1 size 3164 exact baseline True\r\nPreview GET /api/filings 304 revision - size 0 exact baseline False\r\nPreview POST /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nPreview PATCH /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nPreview PUT /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nPreview DELETE /api/filings 405 revision - size 0 exact baseline False\r\nAllow GET True\r\nReader verified revision 1 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\n\n> filesure-company-story@0.1.0 test:e2e\n> playwright test\n\n[WebServer] (node:29392) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n[WebServer] (node:23220) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)\n\nRunning 24 tests using 3 workers\n\n(node:4396) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:41904) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:21680) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.\n(Use `node --trace-warnings ...` to show where the warning was created)\n  ok  1 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 360px (941ms)\n  ok  3 tests\\e2e\\sync.spec.ts:21:1 › polls for a new publication without reloading and pins source evidence to the visible revision (1.2s)\n  ok  4 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 390px (388ms)\n  ok  2 tests\\e2e\\accessibility.spec.ts:4:1 › company profile has no automatically detected WCAG A or AA violations (1.6s)\n  ok  6 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 768px (389ms)\n  ok  5 tests\\e2e\\sync.spec.ts:44:1 › keeps the last good publication during failed sync and recovers on reconnect (601ms)\n  ok  8 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1024px (363ms)\n  ok  9 tests\\e2e\\sync.spec.ts:73:1 › labels the original fallback on a phone and automatically switches back to published data (443ms)\n  ok 10 tests\\e2e\\company-story.spec.ts:4:3 › renders the company story without overflow at 1440px (326ms)\n  ok 11 tests\\e2e\\sync.spec.ts:91:1 › shows loading, handles both sources failing, then retries successfully (463ms)\n  ok 12 tests\\e2e\\company-story.spec.ts:20:1 › financial table exposes the gap, signed losses and withheld comparisons (361ms)\n  ok  7 tests\\e2e\\accessibility.spec.ts:11:1 › expanded quality evidence remains accessible on mobile (2.3s)\n  ok 13 tests\\e2e\\company-story.spec.ts:31:1 › navigation and quality evidence work with keyboard controls (1.3s)\n  ok 14 tests\\e2e\\company-story.spec.ts:45:1 › revised and superseded accounts remain accessible in the journey (1.2s)\n  ok 15 tests\\e2e\\company-story.spec.ts:55:1 › chart tooltip exposes reported values and review status (310ms)\n  ok 16 tests\\e2e\\company-story.spec.ts:69:1 › overview links open the relevant quality evidence and navigation follows the page (657ms)\n  ok 17 tests\\e2e\\company-story.spec.ts:91:1 › direct links open and position quality findings below the sticky header (297ms)\n  ok 18 tests\\e2e\\company-story.spec.ts:102:1 › magnitude evidence includes the flagged filing and neighboring accounts (1.8s)\n  ok 19 tests\\e2e\\company-story.spec.ts:113:1 › charts label missing accounts and flagged amounts without changing their scale (306ms)\n  ok 20 tests\\e2e\\company-story.spec.ts:121:1 › chart keyboard navigation announces missing and flagged periods (289ms)\n  ok 21 tests\\e2e\\company-story.spec.ts:131:1 › shows an error when the source cannot be loaded (147ms)\n  ok 22 tests\\e2e\\company-story.spec.ts:138:1 › shows a meaningful empty state for an empty source (177ms)\n  ok 23 tests\\e2e\\company-story.spec.ts:145:1 › keeps valid records visible alongside invalid and long input (236ms)\n  ok 24 tests\\e2e\\company-story.spec.ts:160:1 › progressively reveals large filing lists (254ms)\n\n  24 passed (15.2s)\n","exit_code":0,"duration":{"secs":34,"nanos":764312300}},"started_at_ms":1798533969347,"completed_at_ms":1798534008316}}
~~~~

## Record 1382

2026-12-29T08:46:52.179Z · Call

`exec` · `call_0391af7f666e4dc180a1120f041b6a06`

~~~~
await eval(load("poll"))(16899)
await eval(load("r"))("Get-Content src/lib/format.ts; Get-Content src/features/company-story/Overview.tsx | Select-Object -Last 16")

~~~~

## Record 1383

2026-12-29T08:46:53.099Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:46:53.099Z","ordinal":3788,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-a6afdac4-5979-4d2e-8423-d0395ce008c9","process_id":"66657","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-Content src/lib/format.ts; Get-Content src/features/company-story/Overview.tsx | Select-Object -Last 16"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-Content src/lib/format.ts; Get-Content src/features/company-story/Overview.tsx | Select-Object -Last 16"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"const amountFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 7 })\r\nconst percentFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })\r\n\r\nexport function formatAmount(value: number): string {\r\n  return Number.isFinite(value) ? amountFormat.format(value) : 'Unavailable'\r\n}\r\n\r\nexport function formatLakh(value: number | null): string {\r\n  return value === null || !Number.isFinite(value) ? 'Unavailable' : 'INR ' + amountFormat.format(value) + ' lakh'\r\n}\r\n\r\nexport function formatPercent(value: number | null): string {\r\n  return value === null || !Number.isFinite(value) ? 'Unavailable' : percentFormat.format(value) + '%'\r\n}\r\n        </div>\r\n      </div>\r\n      <div className=\"metrics-panel\" aria-label=\"Latest reported financial metrics\">\r\n        {metrics.map(({ label, value, money, icon: Icon }) => (\r\n          <div className=\"metric\" key={label}>\r\n            <div className=\"metric-label\"><span className=\"metric-icon\"><Icon size={17} strokeWidth={1.8} /></span>{label}</div>\r\n            <div className=\"metric-value\">{value === null ? 'Unavailable' : money\r\n              ? <><small>INR</small> {formatAmount(value)} <small>lakh</small></>\r\n              : formatPercent(value)}</div>\r\n            <div className=\"metric-caption\">{snapshot ? 'Latest period · FY ' + displayYear(snapshot.period.year) : 'No reporting period'}</div>\r\n          </div>\r\n        ))}\r\n      </div>\r\n    </section>\r\n  )\r\n}\r\n","exit_code":0,"duration":{"secs":0,"nanos":695171900}},"started_at_ms":1798534012235,"completed_at_ms":1798534013099}}
~~~~

## Record 1384

2026-12-29T08:46:53.859Z · Output

`exec` · `call_0391af7f666e4dc180a1120f041b6a06`

~~~~
Script completed
Wall time 1.7 seconds
Output:

~~~~

~~~~
{"chunk_id":"5b61f7","wall_time_seconds":0.0000258,"exit_code":0,"original_token_count":211,"output":"  ok 18 tests\\e2e\\company-story.spec.ts:102:1 › magnitude evidence includes the flagged filing and neighboring accounts (1.8s)\n  ok 19 tests\\e2e\\company-story.spec.ts:113:1 › charts label missing accounts and flagged amounts without changing their scale (306ms)\n  ok 20 tests\\e2e\\company-story.spec.ts:121:1 › chart keyboard navigation announces missing and flagged periods (289ms)\n  ok 21 tests\\e2e\\company-story.spec.ts:131:1 › shows an error when the source cannot be loaded (147ms)\n  ok 22 tests\\e2e\\company-story.spec.ts:138:1 › shows a meaningful empty state for an empty source (177ms)\n  ok 23 tests\\e2e\\company-story.spec.ts:145:1 › keeps valid records visible alongside invalid and long input (236ms)\n  ok 24 tests\\e2e\\company-story.spec.ts:160:1 › progressively reveals large filing lists (254ms)\n\n  24 passed (15.2s)\n"}
~~~~

~~~~
const amountFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 7 })
const percentFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function formatAmount(value: number): string {
  return Number.isFinite(value) ? amountFormat.format(value) : 'Unavailable'
}

export function formatLakh(value: number | null): string {
  return value === null || !Number.isFinite(value) ? 'Unavailable' : 'INR ' + amountFormat.format(value) + ' lakh'
}

export function formatPercent(value: number | null): string {
  return value === null || !Number.isFinite(value) ? 'Unavailable' : percentFormat.format(value) + '%'
}
        </div>
      </div>
      <div className="metrics-panel" aria-label="Latest reported financial metrics">
        {metrics.map(({ label, value, money, icon: Icon }) => (
          <div className="metric" key={label}>
            <div className="metric-label"><span className="metric-icon"><Icon size={17} strokeWidth={1.8} /></span>{label}</div>
            <div className="metric-value">{value === null ? 'Unavailable' : money
              ? <><small>INR</small> {formatAmount(value)} <small>lakh</small></>
              : formatPercent(value)}</div>
            <div className="metric-caption">{snapshot ? 'Latest period · FY ' + displayYear(snapshot.period.year) : 'No reporting period'}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

~~~~

## Record 1385

2026-12-29T08:47:48.582Z · Call

`exec` · `call_84f29dbec1c44097af06e45d94dc1af3`

~~~~
store('harness',String.raw`import { chromium, expect } from '@playwright/test'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createInterface } from 'node:readline'
const vc = join(process.env.LOCALAPPDATA, 'FileSurePreview','vercel.exe')
const preview='${load('pv')}'
const run = promisify(execFile)
const digest=body=>createHash('sha256').update(body).digest('hex')
const baseline = readFileSync('filings.json')
const sample = readFileSync('.visual-check/hosted-sample.json')
let stage='boot', nav=0, outages=false,errors=0
const cache=new Map()
const lines=createInterface({input:process.stdin})[Symbol.asyncIterator]()
async function signal(name){
  stage=name
  console.log(name)
  const reply=await lines.next()
  assert.equal(reply.value,'ok')
}
async function read(path,tag) {
  assert(/^\/(?:assets\/[\w.-]+|data\/filings.json|api\/filings)?$/.test(path))
  if(cache.has(path))return cache.get(path)
  const args=['curl',path,'--deployment',preview,'--','-sS','-i','--max-time','15']
  if(tag) {
    assert(/^W\/"\d+-[0-9a-f]{64}"$/.test(tag))
    args.push('-H','If-None-Match: '+tag)
  }
  const {stdout}=await run(vc,args,{encoding:'buffer',maxBuffer:2000000,timeout:25000, windowsHide:true})
  const split=stdout.indexOf('\r\n\r\n')
  assert(split>0)
  const head=stdout.subarray(0,split).toString('latin1').split('\r\n')
  const status=Number(head.shift().split(' ')[1])
  const body=stdout.subarray(split+4)
  const headers={}
  for(const line of head) {
    const name=line.split(':')[0].toLowerCase()
    if(['content-type','cache-control','etag','x-filings-revision','x-filings-sha256','x-filings-published-at'].includes(name))
      headers[name]=line.slice(name.length+1).trim()
  }
  if(path==='/api/filings'){
    console.log('API',status,Number(headers['x-filings-revision']||0),'conditional',!!tag,'matchingETag',!!tag&&tag===headers.etag)
    if(status===304)assert(tag&&tag===headers.etag)
    else {
      assert.equal(status,200)
      assert.equal(digest(body),headers['x-filings-sha256'])
      assert(body.equals(headers['x-filings-revision']==='2'?sample:baseline))
    }
  } else {
    assert.equal(status,200)
    if(path==='/data/filings.json')assert(body.equals(baseline))
    assert(!/FILESURE_(PUBLISHER|READER)_URL|postgresql:\/\/|BEGIN (?:CERTIFICATE|PRIVATE KEY)/.test(body.toString()))
    cache.set(path,{status,headers,body})
  }
  return {status,headers,body}
}
let browser
try {
  stage='origin'
  const html=(await read('/')).body.toString()
  const paths=Array.from(new Set(html.match(/\/assets\/[\w.-]+/g)))
  console.log('asset count',paths.length)
  assert(paths.length>=3)
  await Promise.all([...paths,'/data/filings.json'].map(p=>read(p)))
  const raw=await read('/api/filings')
  assert.equal(raw.headers['x-filings-revision'],'1')
  stage='conditional'
  assert.equal((await read('/api/filings',raw.headers.etag)).status,304)
  browser=await chromium.launch()
  const page=await browser.newPage({viewport:{width:1440,height:930},reducedMotion:'reduce'})
  page.on('pageerror',()=>errors++)
  page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})
  await page.route('**/*',async route=>{
    try {
      const u=new URL(route.request().url())
      if(u.origin!==preview||u.pathname==='/favicon.ico') return await route.abort()
      if(u.pathname==='/api/filings'&&outages) return await route.fulfill({status:503,body:'{}'})
      const res=await read(u.pathname,route.request().headers()['if-none-match'])
      await route.fulfill(res)
    } catch {console.log('route failure',stage);await route.abort().catch(()=>{})}
  })
  const status=page.locator('.sync-status')
  async function state(rev,timeout=14000){
    stage='revision-'+rev
    const synthetic=rev===2
    await expect(status).toContainText(rev?'Revision '+rev:'Static fallback',{timeout})
    if(rev)await expect(status).toContainText('Up to date')
    stage='metrics-'+rev
    await expect(page.locator('.metric-value')).toHaveText(synthetic?['INR 1,200 lakh','INR 144 lakh','12%']:['INR 1,124.6 lakh','INR 102.3 lakh','9.1%'])
    await expect(page.locator('.quality-brief-count')).toContainText((synthetic?2:3)+' unresolved')
    await expect(page.locator('#quality-DQ-07')).toHaveCount(synthetic?0:1)
    for(const code of ['04','06'])await expect(page.locator('#quality-DQ-'+code)).toHaveCount(1)
    stage='charts-'+rev
    await expect(page.locator('.recharts-surface')).toHaveCount(2)
    await expect(page.getByText('No accounts',{exact:true})).toHaveCount(2)
    await expect(page.locator('.chart-area').getByText('Review',{exact:true})).toHaveCount(synthetic?0:2)
    const bars=[]
    for(const series of ['revenue','profit']){
      const chart=page.locator('.'+series+'-chart')
      await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(8)
      bars.push((await chart.locator('.recharts-bar-rectangle').nth(6).boundingBox()).height)
    }
    assert(bars.every(x=>synthetic?x>20:x<3))
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    console.log('PASS revision',rev,'metrics warnings missing year chart heights',...bars.map(x=>x.toFixed(2)))
  }
  stage='load'
  await page.goto(preview,{timeout:50000})
  await state(1)
  await page.getByText('View financial table').click()
  const table=page.getByRole('table')
  await expect(table.getByRole('row',{name:/2024.25/})).toContainText('Unavailable')
  const before=nav
  if(process.argv.includes('--live')){
    const started=Date.now()
    await signal('PUBLISH')
    await state(2,80000)
    console.log('PASS real poll elapsed seconds',Math.round((Date.now()-started)/1000))
    assert.equal(nav,before)
    await expect(table).toBeVisible()
    await expect(table.getByRole('row',{name:/2023.24/})).toContainText('INR 720 lakh')
    outages=true
    const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))
    await resume()
    await expect(status).toContainText('Sync unavailable')
    await expect(status).toContainText('Revision 2')
    await expect(page.locator('.metric-value').first()).toContainText('1,200')
    console.log('PASS failed refresh retained revision 2')
    await page.setViewportSize({width:360,height:800})
    await page.reload()
    await state(0)
    await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href','/data/filings.json')
    const reloads=nav
    outages=false
    await resume()
    await state(2)
    console.log('PASS fallback recovery')
    await signal('RESTORE')
    await resume()
    await state(3)
    assert.equal(nav,reloads)
    await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href',/^blob:/)
    console.log('PASS restoration without reload')
  }
  assert.equal(errors,0)
  console.log('PASS browser runtime and hosted assets',cache.size)
} catch(e) {
  console.log('FAILED stage',stage,'line',String(e.stack).match(/hosted-check.mjs:(\d+)/)?.[1]||0)
  process.exitCode=1
} finally {
  if(browser)await browser.close()
  process.stdin.destroy()
}`)
store("sample",String.raw`import json
from pathlib import Path
source=json.loads(Path('filings.json').read_bytes())
for idx,year,revenue,profit in [(1,'2023-24',720,68),(2,'2024-25',1200,144)]:
    source['filings'].append(dict(id='PREVIEW-TEST-'+str(idx),form='Accounts',filed='2025-12-0'+str(idx),financial_year=year,unit='lakhs',revenue=revenue,profit=profit,note='Revised'))
source['note']+=' Temporary synthetic preview for synchronization testing only.'
with Path('.visual-check/hosted-sample.json').open('xb') as f:
    f.write(json.dumps(source,ensure_ascii=False).encode('utf8'))`)
await eval(load('r'))(`@'\n${load("sample")}\n'@ | python -; git check-ignore .visual-check/hosted-check.mjs .visual-check/hosted-sample.json`)
text(await tools.apply_patch(`*** Begin Patch\n*** Add File: .visual-check/hosted-check.mjs\n${load('harness').split('\n').map(x=>'+'+x).join('\n')}\n*** End Patch`))

~~~~

## Record 1386

2026-12-29T08:47:49.514Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:47:49.514Z","ordinal":3797,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-749ffe9e-03c8-43e2-bbac-21ea469c16f2","process_id":"67088","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","@'\nimport json\nfrom pathlib import Path\nsource=json.loads(Path('filings.json').read_bytes())\nfor idx,year,revenue,profit in [(1,'2023-24',720,68),(2,'2024-25',1200,144)]:\n    source['filings'].append(dict(id='PREVIEW-TEST-'+str(idx),form='Accounts',filed='2025-12-0'+str(idx),financial_year=year,unit='lakhs',revenue=revenue,profit=profit,note='Revised'))\nsource['note']+=' Temporary synthetic preview for synchronization testing only.'\nwith Path('.visual-check/hosted-sample.json').open('xb') as f:\n    f.write(json.dumps(source,ensure_ascii=False).encode('utf8'))\n'@ | python -; git check-ignore .visual-check/hosted-check.mjs .visual-check/hosted-sample.json"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"@'\nimport json\nfrom pathlib import Path\nsource=json.loads(Path('filings.json').read_bytes())\nfor idx,year,revenue,profit in [(1,'2023-24',720,68),(2,'2024-25',1200,144)]:\n    source['filings'].append(dict(id='PREVIEW-TEST-'+str(idx),form='Accounts',filed='2025-12-0'+str(idx),financial_year=year,unit='lakhs',revenue=revenue,profit=profit,note='Revised'))\nsource['note']+=' Temporary synthetic preview for synchronization testing only.'\nwith Path('.visual-check/hosted-sample.json').open('xb') as f:\n    f.write(json.dumps(source,ensure_ascii=False).encode('utf8'))\n'@ | python -; git check-ignore .visual-check/hosted-check.mjs .visual-check/hosted-sample.json"}],"source":"unified_exec_startup","status":"completed","aggregated_output":".visual-check/hosted-check.mjs\n.visual-check/hosted-sample.json\n","exit_code":0,"duration":{"secs":0,"nanos":709707800}},"started_at_ms":1798534068637,"completed_at_ms":1798534069514}}
~~~~

## Record 1387

2026-12-29T08:47:49.858Z · FileChange

~~~~json
{"timestamp":"2026-12-29T08:47:49.858Z","ordinal":3798,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"FileChange","id":"exec-4912b58e-5b87-4f26-87b1-28e2762a473e","changes":{"D:\\Projects\\FileSure Assessment\\.visual-check\\hosted-check.mjs":{"type":"add","content":"import { chromium, expect } from '@playwright/test'\nimport { execFile } from 'node:child_process'\nimport { promisify } from 'node:util'\nimport { createHash } from 'node:crypto'\nimport { readFileSync } from 'node:fs'\nimport { join } from 'node:path'\nimport assert from 'node:assert/strict'\nimport { createInterface } from 'node:readline'\nconst vc = join(process.env.LOCALAPPDATA, 'FileSurePreview','vercel.exe')\nconst preview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\nconst run = promisify(execFile)\nconst digest=body=>createHash('sha256').update(body).digest('hex')\nconst baseline = readFileSync('filings.json')\nconst sample = readFileSync('.visual-check/hosted-sample.json')\nlet stage='boot', nav=0, outages=false,errors=0\nconst cache=new Map()\nconst lines=createInterface({input:process.stdin})[Symbol.asyncIterator]()\nasync function signal(name){\n  stage=name\n  console.log(name)\n  const reply=await lines.next()\n  assert.equal(reply.value,'ok')\n}\nasync function read(path,tag) {\n  assert(/^\\/(?:assets\\/[\\w.-]+|data\\/filings.json|api\\/filings)?$/.test(path))\n  if(cache.has(path))return cache.get(path)\n  const args=['curl',path,'--deployment',preview,'--','-sS','-i','--max-time','15']\n  if(tag) {\n    assert(/^W\\/\"\\d+-[0-9a-f]{64}\"$/.test(tag))\n    args.push('-H','If-None-Match: '+tag)\n  }\n  const {stdout}=await run(vc,args,{encoding:'buffer',maxBuffer:2000000,timeout:25000, windowsHide:true})\n  const split=stdout.indexOf('\\r\\n\\r\\n')\n  assert(split>0)\n  const head=stdout.subarray(0,split).toString('latin1').split('\\r\\n')\n  const status=Number(head.shift().split(' ')[1])\n  const body=stdout.subarray(split+4)\n  const headers={}\n  for(const line of head) {\n    const name=line.split(':')[0].toLowerCase()\n    if(['content-type','cache-control','etag','x-filings-revision','x-filings-sha256','x-filings-published-at'].includes(name))\n      headers[name]=line.slice(name.length+1).trim()\n  }\n  if(path==='/api/filings'){\n    console.log('API',status,Number(headers['x-filings-revision']||0),'conditional',!!tag,'matchingETag',!!tag&&tag===headers.etag)\n    if(status===304)assert(tag&&tag===headers.etag)\n    else {\n      assert.equal(status,200)\n      assert.equal(digest(body),headers['x-filings-sha256'])\n      assert(body.equals(headers['x-filings-revision']==='2'?sample:baseline))\n    }\n  } else {\n    assert.equal(status,200)\n    if(path==='/data/filings.json')assert(body.equals(baseline))\n    assert(!/FILESURE_(PUBLISHER|READER)_URL|postgresql:\\/\\/|BEGIN (?:CERTIFICATE|PRIVATE KEY)/.test(body.toString()))\n    cache.set(path,{status,headers,body})\n  }\n  return {status,headers,body}\n}\nlet browser\ntry {\n  stage='origin'\n  const html=(await read('/')).body.toString()\n  const paths=Array.from(new Set(html.match(/\\/assets\\/[\\w.-]+/g)))\n  console.log('asset count',paths.length)\n  assert(paths.length>=3)\n  await Promise.all([...paths,'/data/filings.json'].map(p=>read(p)))\n  const raw=await read('/api/filings')\n  assert.equal(raw.headers['x-filings-revision'],'1')\n  stage='conditional'\n  assert.equal((await read('/api/filings',raw.headers.etag)).status,304)\n  browser=await chromium.launch()\n  const page=await browser.newPage({viewport:{width:1440,height:930},reducedMotion:'reduce'})\n  page.on('pageerror',()=>errors++)\n  page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})\n  await page.route('**/*',async route=>{\n    try {\n      const u=new URL(route.request().url())\n      if(u.origin!==preview||u.pathname==='/favicon.ico') return await route.abort()\n      if(u.pathname==='/api/filings'&&outages) return await route.fulfill({status:503,body:'{}'})\n      const res=await read(u.pathname,route.request().headers()['if-none-match'])\n      await route.fulfill(res)\n    } catch {console.log('route failure',stage);await route.abort().catch(()=>{})}\n  })\n  const status=page.locator('.sync-status')\n  async function state(rev,timeout=14000){\n    stage='revision-'+rev\n    const synthetic=rev===2\n    await expect(status).toContainText(rev?'Revision '+rev:'Static fallback',{timeout})\n    if(rev)await expect(status).toContainText('Up to date')\n    stage='metrics-'+rev\n    await expect(page.locator('.metric-value')).toHaveText(synthetic?['INR 1,200 lakh','INR 144 lakh','12%']:['INR 1,124.6 lakh','INR 102.3 lakh','9.1%'])\n    await expect(page.locator('.quality-brief-count')).toContainText((synthetic?2:3)+' unresolved')\n    await expect(page.locator('#quality-DQ-07')).toHaveCount(synthetic?0:1)\n    for(const code of ['04','06'])await expect(page.locator('#quality-DQ-'+code)).toHaveCount(1)\n    stage='charts-'+rev\n    await expect(page.locator('.recharts-surface')).toHaveCount(2)\n    await expect(page.getByText('No accounts',{exact:true})).toHaveCount(2)\n    await expect(page.locator('.chart-area').getByText('Review',{exact:true})).toHaveCount(synthetic?0:2)\n    const bars=[]\n    for(const series of ['revenue','profit']){\n      const chart=page.locator('.'+series+'-chart')\n      await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(8)\n      bars.push((await chart.locator('.recharts-bar-rectangle').nth(6).boundingBox()).height)\n    }\n    assert(bars.every(x=>synthetic?x>20:x<3))\n    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))\n    console.log('PASS revision',rev,'metrics warnings missing year chart heights',...bars.map(x=>x.toFixed(2)))\n  }\n  stage='load'\n  await page.goto(preview,{timeout:50000})\n  await state(1)\n  await page.getByText('View financial table').click()\n  const table=page.getByRole('table')\n  await expect(table.getByRole('row',{name:/2024.25/})).toContainText('Unavailable')\n  const before=nav\n  if(process.argv.includes('--live')){\n    const started=Date.now()\n    await signal('PUBLISH')\n    await state(2,80000)\n    console.log('PASS real poll elapsed seconds',Math.round((Date.now()-started)/1000))\n    assert.equal(nav,before)\n    await expect(table).toBeVisible()\n    await expect(table.getByRole('row',{name:/2023.24/})).toContainText('INR 720 lakh')\n    outages=true\n    const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))\n    await resume()\n    await expect(status).toContainText('Sync unavailable')\n    await expect(status).toContainText('Revision 2')\n    await expect(page.locator('.metric-value').first()).toContainText('1,200')\n    console.log('PASS failed refresh retained revision 2')\n    await page.setViewportSize({width:360,height:800})\n    await page.reload()\n    await state(0)\n    await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href','/data/filings.json')\n    const reloads=nav\n    outages=false\n    await resume()\n    await state(2)\n    console.log('PASS fallback recovery')\n    await signal('RESTORE')\n    await resume()\n    await state(3)\n    assert.equal(nav,reloads)\n    await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href',/^blob:/)\n    console.log('PASS restoration without reload')\n  }\n  assert.equal(errors,0)\n  console.log('PASS browser runtime and hosted assets',cache.size)\n} catch(e) {\n  console.log('FAILED stage',stage,'line',String(e.stack).match(/hosted-check.mjs:(\\d+)/)?.[1]||0)\n  process.exitCode=1\n} finally {\n  if(browser)await browser.close()\n  process.stdin.destroy()\n}\n"}},"status":"completed","stdout":"Success. Updated the following files:\nA .visual-check/hosted-check.mjs\n","stderr":""},"started_at_ms":1798534069528,"completed_at_ms":1798534069858}}
~~~~

## Record 1388

2026-12-29T08:47:49.870Z · Output

`exec` · `call_84f29dbec1c44097af06e45d94dc1af3`

~~~~
Script completed
Wall time 1.3 seconds
Output:

~~~~

~~~~
.visual-check/hosted-check.mjs
.visual-check/hosted-sample.json

~~~~

~~~~
{}
~~~~

## Record 1389

2026-12-29T08:48:02.331Z · Call

`exec` · `call_8324998fe09b4e54b0b49383c067b42c`

~~~~
// @exec: {"yield_time_ms": 1}
store('live',String.raw`
sample=Path('.visual-check/hosted-sample.json')
data=sample.read_bytes()
assert json.loads(data)['filings'][:-2]==json.loads(base)['filings']
assert all(x['id'].startswith('PREVIEW-TEST-') for x in json.loads(data)['filings'][-2:])
assert current()[0]==1
print('Test digest',hashlib.sha256(data).hexdigest(),flush=True)
def restore():
    r=current()
    if r[0]==2 and r[2].encode()==data:
        print('Restoring reviewed bytes as new publication',flush=True)
        publish('filings.json',2)
        r=current()
    assert r[0]==3 and r[2].encode()==base
    print('Restoration verified',flush=True)
p=sp.Popen(['node','.visual-check/hosted-check.mjs','--live'],stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL,text=True)
started=False
try:
    for s in p.stdout:
        print(s.strip(),flush=True)
        if s.strip()=='PUBLISH':
            assert not started
            assert current()[0]==1
            started=True
            assert publish(sample,1)==0
            r=current()
            assert r[0]==2 and r[2].encode()==data
            p.stdin.write('ok\n')
            p.stdin.flush()
        if s.strip()=='RESTORE':
            restore()
            p.stdin.write('ok\n')
            p.stdin.flush()
    assert p.wait(timeout=30)==0 and started
finally:
    if started: restore()
    if p.poll() is None: p.terminate()
`)
await eval(load('py'))(load('live'),"Allow the protected preview browser test to publish one labeled test revision only after the baseline checks pass, then restore the exact original bytes in a new revision even if testing fails?",'',{yield_time_ms:1000})

~~~~

## Record 1390

2026-12-29T08:48:02.385Z · Output

`exec` · `call_8324998fe09b4e54b0b49383c067b42c`

~~~~
Script running with cell ID 22
Wall time 0.0 seconds
Output:

~~~~

## Record 1391

2026-12-29T08:48:07.928Z · Call

`wait` · `call_434c8ede6e1c442fbd33897b0634b857`

~~~~
{"cell_id":"22","yield_time_ms":1000}
~~~~

## Record 1392

2026-12-29T08:49:18.238Z · Output

`wait` · `call_434c8ede6e1c442fbd33897b0634b857`

~~~~
Script running with cell ID 22
Wall time 1.0 seconds
Output:

~~~~

## Record 1393

2026-12-29T08:49:32.504Z · Call

`exec` · `call_1e53130fa79148a9af7cc7ecfe71885d`

~~~~
text(await tools.apply_patch(`*** Begin Patch
*** Update File: BACKEND-REPORT.md
@@
-static assessment on \`main\`. This work includes no hosted changes, AI assistant
-or assessment submission. Hosted Supabase and Vercel verification is pending.
+static assessment on \`main\`. The optional backend runs only in an isolated
+Supabase project and protected Vercel preview. The public production site
+remains static. See [hosted verification](./HOSTED-VERIFICATION.md) for results.
@@
-These steps are for an isolated development project. They were not performed
-on the hosted assessment. No paid resources are required for local testing.
+These steps are for a new isolated development project. The existing preview
+already has the migration and baseline. Do not rerun setup on it.
@@
    See [Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres)
    and [database roles](https://supabase.com/docs/guides/database/postgres/roles).
+   The [server CA module](./server/supabase-ca.ts) contains only the public
+   Supabase Root 2021 CA. Node uses it for shared pooler hosts and retains
+   certificate and hostname verification. Other remote hosts use Node's normal
+   trust store. For rotation, obtain the new root from
+   [Database Settings](https://supabase.com/docs/guides/platform/ssl-enforcement),
+   independently verify the DER SHA-256 and update the public certificate
+   and fingerprint test together. Recheck both restricted connections.
+   Never disable verification or trust a certificate supplied by the peer.
@@
-For a future preview, scope the reader secret to an isolated preview
-environment. Verify the function, response headers, conditional reads,
-anonymous access, publishing and fallback there before considering a merge.
-Leave the existing production project settings unchanged.
+The Vercel reader secret is scoped to Preview on \`feature/versioned-filings\`.
+Keep the publisher off Vercel and leave production settings unchanged.
@@
-- The local server exercised PostgreSQL and the actual handler. Hosted Supabase
-  pooling, Vercel routing and the production environment remain untested for
-  this branch. Browser viewport checks do not cover every physical device.
+- The hosted tests cover the protected preview. They do not establish public
+  access to the dynamic backend or production readiness under sustained load.
+  Browser viewport checks do not cover every physical device.
*** End Patch`))

~~~~

## Record 1394

2026-12-29T08:49:32.901Z · FileChange

~~~~json
{"timestamp":"2026-12-29T08:49:32.901Z","ordinal":3819,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"FileChange","id":"exec-9eef3050-39ab-4e0b-b660-6edc98cb978e","changes":{"D:\\Projects\\FileSure Assessment\\BACKEND-REPORT.md":{"type":"update","unified_diff":"@@ -3,4 +3,5 @@\n The local branch `feature/versioned-filings` starts at `5617d03`, the verified\n-static assessment on `main`. This work includes no hosted changes, AI assistant\n-or assessment submission. Hosted Supabase and Vercel verification is pending.\n+static assessment on `main`. The optional backend runs only in an isolated\n+Supabase project and protected Vercel preview. The public production site\n+remains static. See [hosted verification](./HOSTED-VERIFICATION.md) for results.\n \n@@ -72,4 +73,4 @@\n \n-These steps are for an isolated development project. They were not performed\n-on the hosted assessment. No paid resources are required for local testing.\n+These steps are for a new isolated development project. The existing preview\n+already has the migration and baseline. Do not rerun setup on it.\n \n@@ -90,2 +91,10 @@\n    and [database roles](https://supabase.com/docs/guides/database/postgres/roles).\n+   The [server CA module](./server/supabase-ca.ts) contains only the public\n+   Supabase Root 2021 CA. Node uses it for shared pooler hosts and retains\n+   certificate and hostname verification. Other remote hosts use Node's normal\n+   trust store. For rotation, obtain the new root from\n+   [Database Settings](https://supabase.com/docs/guides/platform/ssl-enforcement),\n+   independently verify the DER SHA-256 and update the public certificate\n+   and fingerprint test together. Recheck both restricted connections.\n+   Never disable verification or trust a certificate supplied by the peer.\n 4. Inject the following variables into the indicated server processes through\n@@ -134,6 +143,4 @@\n \n-For a future preview, scope the reader secret to an isolated preview\n-environment. Verify the function, response headers, conditional reads,\n-anonymous access, publishing and fallback there before considering a merge.\n-Leave the existing production project settings unchanged.\n+The Vercel reader secret is scoped to Preview on `feature/versioned-filings`.\n+Keep the publisher off Vercel and leave production settings unchanged.\n \n@@ -179,4 +186,4 @@\n   load, hosted costs and provider limits remain unmeasured.\n-- The local server exercised PostgreSQL and the actual handler. Hosted Supabase\n-  pooling, Vercel routing and the production environment remain untested for\n-  this branch. Browser viewport checks do not cover every physical device.\n+- The hosted tests cover the protected preview. They do not establish public\n+  access to the dynamic backend or production readiness under sustained load.\n+  Browser viewport checks do not cover every physical device.\n","move_path":null}},"status":"completed","stdout":"Success. Updated the following files:\nM BACKEND-REPORT.md\n","stderr":""},"started_at_ms":1798534172580,"completed_at_ms":1798534172901}}
~~~~

## Record 1395

2026-12-29T08:49:32.927Z · Output

`exec` · `call_1e53130fa79148a9af7cc7ecfe71885d`

~~~~
Script completed
Wall time 0.4 seconds
Output:

~~~~

~~~~
{}
~~~~

## Record 1396

2026-12-29T08:49:38.940Z · Call

`wait` · `call_c87f776d03aa4159a8ded9bd326f6522`

~~~~
{"cell_id":"22","yield_time_ms":1000}
~~~~

## Record 1397

2026-12-29T08:49:39.007Z · Output

`wait` · `call_c87f776d03aa4159a8ded9bd326f6522`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
Reader verified revision 1 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c
Test digest 70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985
asset count 4

~~~~

~~~~
85901
~~~~

## Record 1398

2026-12-29T08:49:41.325Z · Call

`exec` · `call_df565cbc1ce245c59ea49031526d8608`

~~~~
await eval(load("poll"))(85901)

~~~~

## Record 1399

2026-12-29T08:49:46.358Z · Output

`exec` · `call_df565cbc1ce245c59ea49031526d8608`

~~~~
Script completed
Wall time 5.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"f0b0da","wall_time_seconds":5.0058885,"session_id":85901,"original_token_count":120,"output":"API 200 1 conditional false matchingETag false\r\nAPI 304 0 conditional true matchingETag true\r\nAPI 200 1 conditional false matchingETag false\r\nPASS revision 1 metrics warnings missing year chart heights 1.38 0.65\r\nPUBLISH\r\nReader verified revision 1 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nNode publication success True\r\nRevision and review warnings ['2', '2']\r\nReader verified revision 2 70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985\r\n"}
~~~~

## Record 1400

2026-12-29T08:49:53.309Z · Call

`exec` · `call_5c2994156e12428ebd184487d92a9bb8`

~~~~
await eval(load('r'))(`Select-String -Path README.md -Pattern 'backend|hosted|preview|vercel|static|branch|production'; git diff --stat; git status -sb; Get-Content src/features/company-story/Performance.tsx | Select-Object -Skip 150 -First 48; Get-Content src/features/company-story/Quality.tsx | Select-Object -Skip 113 -First 24`)

~~~~

## Record 1401

2026-12-29T08:49:54.310Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:49:54.310Z","ordinal":3836,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-cdfdf882-e9d0-4ab2-a587-2a5853c7e064","process_id":"91121","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Select-String -Path README.md -Pattern 'backend|hosted|preview|vercel|static|branch|production'; git diff --stat; git status -sb; Get-Content src/features/company-story/Performance.tsx | Select-Object -Skip 150 -First 48; Get-Content src/features/company-story/Quality.tsx | Select-Object -Skip 113 -First 24"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Select-String -Path README.md -Pattern 'backend|hosted|preview|vercel|static|branch|production'; git diff --stat; git status -sb; Get-Content src/features/company-story/Performance.tsx | Select-Object -Skip 150 -First 48; Get-Content src/features/company-story/Quality.tsx | Select-Object -Skip 113 -First 24"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"\r\nREADME.md:5:**Verified assessment** — [Open the original production \r\nsite](https://filesure-company-story-eta.vercel.app/).\r\nREADME.md:6:The [deployment report](./DEPLOYMENT-REPORT.md) covers the static assessment on `main`.\r\nREADME.md:8:**Backend feature branch** — This branch adds versioned Supabase PostgreSQL\r\nREADME.md:9:snapshots and a read-only Vercel Function. See the [implementation and setup\r\nREADME.md:10:report](./BACKEND-REPORT.md) for provisioning, safe publication, local testing\r\nREADME.md:11:and limitations. The backend has only been tested locally.\r\nREADME.md:24:data as a static fallback. To read published snapshots, supply\r\nREADME.md:39:On Windows, `py -3` can replace `python` when the launcher is configured. The audit uses assertions and \r\nshould run without `-O`. Browser tests build and serve the production bundle on port 4173.\r\nREADME.md:42:disposable local PostgreSQL cluster as described in the backend report.\r\nREADME.md:84:vercel.json                      Vite build settings\r\nREADME.md:112:The production site has been verified as described in the deployment report.\r\nREADME.md:116:The application builds to `dist/` with `npm run build`. Run `npm run preview`\r\nREADME.md:118:database. A static-only host can display the bundled baseline, while dynamic\r\nREADME.md:121:For a future isolated preview, the repository root includes both the Vite\r\nREADME.md:122:project and the Vercel Function. Configure only the reader connection in the\r\nREADME.md:123:preview environment. Keep the publisher credential in the trusted operator\r\nwarning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\n BACKEND-REPORT.md | 29 ++++++++++++++++++-----------\n 1 file changed, 18 insertions(+), 11 deletions(-)\n## feature/versioned-filings...origin/feature/versioned-filings\n M BACKEND-REPORT.md\n              </p>)}\r\n            </div>\r\n            <a href=\"#quality\" aria-label=\"Read data quality findings\"><ArrowUpRight size={16} /></a>\r\n          </div>}\r\n          <details className=\"table-disclosure\">\r\n            <summary><Table2 size={17} /> View financial table</summary>\r\n            <div className=\"table-scroll\" tabIndex={0} role=\"region\" aria-label=\"Financial data table, scroll horizontally if needed\">\r\n              <table>\r\n                <caption>Financial accounts · amounts in INR lakh</caption>\r\n                <thead><tr><th>Financial year</th><th>Revenue</th><th>Profit / loss</th><th>Margin</th><th>Revenue YoY</th><th>Quality</th></tr></thead>\r\n                <tbody>{story.map(s => <tr key={s.period.year}>\r\n                  <th scope=\"row\">{displayYear(s.period.year)}</th>\r\n                  <td>{formatLakh(s.revenue)}</td><td>{formatLakh(s.profit)}</td>\r\n                  <td>{formatPercent(s.margin.value)}</td>\r\n                  <td title={s.yoy.reason ?? undefined}>{formatPercent(s.yoy.value)}</td>\r\n                  <td>{s.period.suspect ? <span className=\"inline-warning\"><TriangleAlert size={14} /> As reported</span> : s.period.state}</td>\r\n                </tr>)}</tbody>\r\n              </table>\r\n            </div>\r\n          </details>\r\n          <Evidence records={data.records.filter(r => r.filing.form === 'Accounts')} data={data} />\r\n        </div>\r\n      ) : <div className=\"surface empty-panel\" role=\"status\">No financial accounts are available to chart.</div>}\r\n    </section>\r\n  )\r\n}\r\n    <section id=\"quality\" className=\"story-section\">\r\n      <div className=\"section-heading\">\r\n        <div><span className=\"eyebrow\">03 / Transparency</span><h2>Data quality &amp; sources</h2>\r\n          <p>How the filings were interpreted, and where uncertainty remains.</p></div>\r\n      </div>\r\n      <div className=\"surface quality-panel\">\r\n        <div className=\"quality-summary\">\r\n          <span><CheckCircle2 size={17} /> {resolved} resolved</span>\r\n          <span className=\"quality-review\"><TriangleAlert size={17} /> {review} need review</span>\r\n          <span><CircleHelp size={17} /> {data.issues.length - resolved - review} coverage {data.issues.length - resolved - review === 1 ? 'note' : 'notes'}</span>\r\n        </div>\r\n        {data.issues.length ? [...data.issues].sort((a, b) => a.code.localeCompare(b.code)).slice(0, limit).map((issue, index) => {\r\n          const explanation = explanations[issue.code]\r\n          const indexes = evidenceIndexes(issue, data)\r\n          const status = issue.kind === 'resolved' ? 'Resolved' : issue.kind === 'info' ? 'Coverage note' : 'Needs review'\r\n          return (\r\n            <details className=\"quality-row\" key={issue.code + '-' + index}\r\n              id={data.issues.find(i => i.code === issue.code) === issue ? 'quality-' + issue.code : undefined}>\r\n              <summary>\r\n                <span className=\"quality-code\">{issue.code}</span>\r\n                <span className=\"quality-title\">{explanation.title}</span>\r\n                <span className={'quality-status ' + issue.kind}>{status}</span>\r\n                <ChevronDown size={17} className=\"chevron\" />\r\n              </summary>\r\n\r\n","exit_code":0,"duration":{"secs":0,"nanos":785013000}},"started_at_ms":1798534193354,"completed_at_ms":1798534194310}}
~~~~

## Record 1402

2026-12-29T08:49:55.056Z · Output

`exec` · `call_5c2994156e12428ebd184487d92a9bb8`

~~~~
Script completed
Wall time 1.7 seconds
Output:

~~~~

~~~~

README.md:5:**Verified assessment** — [Open the original production 
site](https://filesure-company-story-eta.vercel.app/).
README.md:6:The [deployment report](./DEPLOYMENT-REPORT.md) covers the static assessment on `main`.
README.md:8:**Backend feature branch** — This branch adds versioned Supabase PostgreSQL
README.md:9:snapshots and a read-only Vercel Function. See the [implementation and setup
README.md:10:report](./BACKEND-REPORT.md) for provisioning, safe publication, local testing
README.md:11:and limitations. The backend has only been tested locally.
README.md:24:data as a static fallback. To read published snapshots, supply
README.md:39:On Windows, `py -3` can replace `python` when the launcher is configured. The audit uses assertions and 
should run without `-O`. Browser tests build and serve the production bundle on port 4173.
README.md:42:disposable local PostgreSQL cluster as described in the backend report.
README.md:84:vercel.json                      Vite build settings
README.md:112:The production site has been verified as described in the deployment report.
README.md:116:The application builds to `dist/` with `npm run build`. Run `npm run preview`
README.md:118:database. A static-only host can display the bundled baseline, while dynamic
README.md:121:For a future isolated preview, the repository root includes both the Vite
README.md:122:project and the Vercel Function. Configure only the reader connection in the
README.md:123:preview environment. Keep the publisher credential in the trusted operator
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it
 BACKEND-REPORT.md | 29 ++++++++++++++++++-----------
 1 file changed, 18 insertions(+), 11 deletions(-)
## feature/versioned-filings...origin/feature/versioned-filings
 M BACKEND-REPORT.md
              </p>)}
            </div>
            <a href="#quality" aria-label="Read data quality findings"><ArrowUpRight size={16} /></a>
          </div>}
          <details className="table-disclosure">
            <summary><Table2 size={17} /> View financial table</summary>
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Financial data table, scroll horizontally if needed">
              <table>
                <caption>Financial accounts · amounts in INR lakh</caption>
                <thead><tr><th>Financial year</th><th>Revenue</th><th>Profit / loss</th><th>Margin</th><th>Revenue YoY</th><th>Quality</th></tr></thead>
                <tbody>{story.map(s => <tr key={s.period.year}>
                  <th scope="row">{displayYear(s.period.year)}</th>
                  <td>{formatLakh(s.revenue)}</td><td>{formatLakh(s.profit)}</td>
                  <td>{formatPercent(s.margin.value)}</td>
                  <td title={s.yoy.reason ?? undefined}>{formatPercent(s.yoy.value)}</td>
                  <td>{s.period.suspect ? <span className="inline-warning"><TriangleAlert size={14} /> As reported</span> : s.period.state}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </details>
          <Evidence records={data.records.filter(r => r.filing.form === 'Accounts')} data={data} />
        </div>
      ) : <div className="surface empty-panel" role="status">No financial accounts are available to chart.</div>}
    </section>
  )
}
    <section id="quality" className="story-section">
      <div className="section-heading">
        <div><span className="eyebrow">03 / Transparency</span><h2>Data quality &amp; sources</h2>
          <p>How the filings were interpreted, and where uncertainty remains.</p></div>
      </div>
      <div className="surface quality-panel">
        <div className="quality-summary">
          <span><CheckCircle2 size={17} /> {resolved} resolved</span>
          <span className="quality-review"><TriangleAlert size={17} /> {review} need review</span>
          <span><CircleHelp size={17} /> {data.issues.length - resolved - review} coverage {data.issues.length - resolved - review === 1 ? 'note' : 'notes'}</span>
        </div>
        {data.issues.length ? [...data.issues].sort((a, b) => a.code.localeCompare(b.code)).slice(0, limit).map((issue, index) => {
          const explanation = explanations[issue.code]
          const indexes = evidenceIndexes(issue, data)
          const status = issue.kind === 'resolved' ? 'Resolved' : issue.kind === 'info' ? 'Coverage note' : 'Needs review'
          return (
            <details className="quality-row" key={issue.code + '-' + index}
              id={data.issues.find(i => i.code === issue.code) === issue ? 'quality-' + issue.code : undefined}>
              <summary>
                <span className="quality-code">{issue.code}</span>
                <span className="quality-title">{explanation.title}</span>
                <span className={'quality-status ' + issue.kind}>{status}</span>
                <ChevronDown size={17} className="chevron" />
              </summary>


~~~~

## Record 1403

2026-12-29T08:51:07.338Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:51:07.338Z","ordinal":3839,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-53d06778-b4b9-414b-aba1-16773a4da53d","process_id":"85901","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\n\nsample=Path('.visual-check/hosted-sample.json')\ndata=sample.read_bytes()\nassert json.loads(data)['filings'][:-2]==json.loads(base)['filings']\nassert all(x['id'].startswith('PREVIEW-TEST-') for x in json.loads(data)['filings'][-2:])\nassert current()[0]==1\nprint('Test digest',hashlib.sha256(data).hexdigest(),flush=True)\ndef restore():\n    r=current()\n    if r[0]==2 and r[2].encode()==data:\n        print('Restoring reviewed bytes as new publication',flush=True)\n        publish('filings.json',2)\n        r=current()\n    assert r[0]==3 and r[2].encode()==base\n    print('Restoration verified',flush=True)\np=sp.Popen(['node','.visual-check/hosted-check.mjs','--live'],stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL,text=True)\nstarted=False\ntry:\n    for s in p.stdout:\n        print(s.strip(),flush=True)\n        if s.strip()=='PUBLISH':\n            assert not started\n            assert current()[0]==1\n            started=True\n            assert publish(sample,1)==0\n            r=current()\n            assert r[0]==2 and r[2].encode()==data\n            p.stdin.write('ok\\n')\n            p.stdin.flush()\n        if s.strip()=='RESTORE':\n            restore()\n            p.stdin.write('ok\\n')\n            p.stdin.flush()\n    assert p.wait(timeout=30)==0 and started\nfinally:\n    if started: restore()\n    if p.poll() is None: p.terminate()\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\n"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\n\nsample=Path('.visual-check/hosted-sample.json')\ndata=sample.read_bytes()\nassert json.loads(data)['filings'][:-2]==json.loads(base)['filings']\nassert all(x['id'].startswith('PREVIEW-TEST-') for x in json.loads(data)['filings'][-2:])\nassert current()[0]==1\nprint('Test digest',hashlib.sha256(data).hexdigest(),flush=True)\ndef restore():\n    r=current()\n    if r[0]==2 and r[2].encode()==data:\n        print('Restoring reviewed bytes as new publication',flush=True)\n        publish('filings.json',2)\n        r=current()\n    assert r[0]==3 and r[2].encode()==base\n    print('Restoration verified',flush=True)\np=sp.Popen(['node','.visual-check/hosted-check.mjs','--live'],stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL,text=True)\nstarted=False\ntry:\n    for s in p.stdout:\n        print(s.strip(),flush=True)\n        if s.strip()=='PUBLISH':\n            assert not started\n            assert current()[0]==1\n            started=True\n            assert publish(sample,1)==0\n            r=current()\n            assert r[0]==2 and r[2].encode()==data\n            p.stdin.write('ok\\n')\n            p.stdin.flush()\n        if s.strip()=='RESTORE':\n            restore()\n            p.stdin.write('ok\\n')\n            p.stdin.flush()\n    assert p.wait(timeout=30)==0 and started\nfinally:\n    if started: restore()\n    if p.poll() is None: p.terminate()\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\n"}],"source":"unified_exec_startup","status":"failed","aggregated_output":"Reader verified revision 1 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nTest digest 70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985\r\nasset count 4\r\nAPI 200 1 conditional false matchingETag false\r\nAPI 304 0 conditional true matchingETag true\r\nAPI 200 1 conditional false matchingETag false\r\nPASS revision 1 metrics warnings missing year chart heights 1.38 0.65\r\nPUBLISH\r\nReader verified revision 1 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nNode publication success True\r\nRevision and review warnings ['2', '2']\r\nReader verified revision 2 70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985\r\nAPI 200 2 conditional true matchingETag false\r\nFAILED stage revision-2 line 89\r\nReader verified revision 2 70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985\r\nRestoring reviewed bytes as new publication\r\nNode publication success True\r\nRevision and review warnings ['3', '3']\r\nReader verified revision 3 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nRestoration verified\r\nSanitized exception AssertionError None [74]\r\n","exit_code":1,"duration":{"secs":108,"nanos":936858900}},"started_at_ms":1798534082428,"completed_at_ms":1798534267338}}
~~~~

## Record 1404

2026-12-29T08:51:18.522Z · Call

`exec` · `call_73d4c60ee04b44a6bffa9ebae4ded88e`

~~~~
await eval(load("r"))(`Get-Content README.md | Select-Object -Last 22; git diff --check; Get-Content .visual-check/hosted-check.mjs | Select-String 'restore|revision-|setViewport'`)

~~~~

## Record 1405

2026-12-29T08:51:19.428Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:51:19.428Z","ordinal":3844,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-ebaa849f-ec24-46d9-a6dc-a3b9a520208f","process_id":"2536","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-Content README.md | Select-Object -Last 22; git diff --check; Get-Content .visual-check/hosted-check.mjs | Select-String 'restore|revision-|setViewport'"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-Content README.md | Select-Object -Last 22; git diff --check; Get-Content .visual-check/hosted-check.mjs | Select-String 'restore|revision-|setViewport'"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"Run the verification commands above, then open the local application. Inspect the five viewport widths used by the browser tests. Check the financial table for the missing year, signed losses and unavailable comparisons. Open the duplicate and revision evidence, the loan warning and the flagged-year finding. Compare the displayed values and raw rows with `DATA-QUALITY.md`.\r\n\r\nSee [FRONTEND-REPORT.md](./FRONTEND-REPORT.md) for frontend decisions and verification. The earlier [IMPLEMENTATION-REPORT.md](./IMPLEMENTATION-REPORT.md) records the foundation stage.\r\n\r\nThe latest storytelling and navigation changes are documented in [REFINEMENT-REPORT.md](./REFINEMENT-REPORT.md).\r\n\r\nThe independent-review corrections and final verification results are documented in [FINAL-VERIFICATION.md](./FINAL-VERIFICATION.md).\r\n\r\nThe source is published in the [GitHub repository](https://github.com/Mak1565/filesure-company-story).\r\nThe production site has been verified as described in the deployment report.\r\n\r\n## Runtime configuration\r\n\r\nThe application builds to `dist/` with `npm run build`. Run `npm run preview`\r\nto serve that bundle with the local API adapter. Only the server reads the\r\ndatabase. A static-only host can display the bundled baseline, while dynamic\r\nupdates require the function in `api/filings.ts` and the migrated database.\r\n\r\nFor a future isolated preview, the repository root includes both the Vite\r\nproject and the Vercel Function. Configure only the reader connection in the\r\npreview environment. Keep the publisher credential in the trusted operator\r\nenvironment. All published fields, including original evidence, are public.\r\nwarning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\n\r\n    stage='revision-'+rev\r\n    await page.setViewportSize({width:360,height:800})\r\n    await signal('RESTORE')\r\n\r\n","exit_code":0,"duration":{"secs":0,"nanos":700183600}},"started_at_ms":1798534278560,"completed_at_ms":1798534279427}}
~~~~

## Record 1406

2026-12-29T08:51:19.453Z · Output

`exec` · `call_73d4c60ee04b44a6bffa9ebae4ded88e`

~~~~
Script completed
Wall time 0.9 seconds
Output:

~~~~

~~~~
Run the verification commands above, then open the local application. Inspect the five viewport widths used by the browser tests. Check the financial table for the missing year, signed losses and unavailable comparisons. Open the duplicate and revision evidence, the loan warning and the flagged-year finding. Compare the displayed values and raw rows with `DATA-QUALITY.md`.

See [FRONTEND-REPORT.md](./FRONTEND-REPORT.md) for frontend decisions and verification. The earlier [IMPLEMENTATION-REPORT.md](./IMPLEMENTATION-REPORT.md) records the foundation stage.

The latest storytelling and navigation changes are documented in [REFINEMENT-REPORT.md](./REFINEMENT-REPORT.md).

The independent-review corrections and final verification results are documented in [FINAL-VERIFICATION.md](./FINAL-VERIFICATION.md).

The source is published in the [GitHub repository](https://github.com/Mak1565/filesure-company-story).
The production site has been verified as described in the deployment report.

## Runtime configuration

The application builds to `dist/` with `npm run build`. Run `npm run preview`
to serve that bundle with the local API adapter. Only the server reads the
database. A static-only host can display the bundled baseline, while dynamic
updates require the function in `api/filings.ts` and the migrated database.

For a future isolated preview, the repository root includes both the Vite
project and the Vercel Function. Configure only the reader connection in the
preview environment. Keep the publisher credential in the trusted operator
environment. All published fields, including original evidence, are public.
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it

    stage='revision-'+rev
    await page.setViewportSize({width:360,height:800})
    await signal('RESTORE')


~~~~

## Record 1407

2026-12-29T08:51:38.100Z · Call

`exec` · `call_3e9788f62e4545a0a7a914ee479070f1`

~~~~
await eval(load("poll"))(85901)

~~~~

## Record 1408

2026-12-29T08:51:38.156Z · Output

`exec` · `call_3e9788f62e4545a0a7a914ee479070f1`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"d25e16","wall_time_seconds":0.0000156,"exit_code":1,"original_token_count":113,"output":"API 200 2 conditional true matchingETag false\r\nFAILED stage revision-2 line 89\r\nReader verified revision 2 70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985\r\nRestoring reviewed bytes as new publication\r\nNode publication success True\r\nRevision and review warnings ['3', '3']\r\nReader verified revision 3 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nRestoration verified\r\nSanitized exception AssertionError None [74]\r\n"}
~~~~

## Record 1409

2026-12-29T08:51:44.302Z · Call

`exec` · `call_6dfcfb6e9db84651b8c0d56e67047fd4`

~~~~
await eval(load("r"))(`$i=0; Get-Content .visual-check/hosted-check.mjs | ForEach-Object {$i++; if($i -gt 78){"$i $_"}}; git grep -n -i -E 'up to date|sync-status|checking' -- src; Get-Content src/App.tsx; Get-Content src/data/ingest.ts | Select-Object -First 54`)

~~~~

## Record 1410

2026-12-29T08:51:45.969Z · CommandExecution

~~~~~~~~~~~~~~~~~~~~~~~~json
{"timestamp":"2026-12-29T08:51:45.969Z","ordinal":3859,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-8ef06562-bfeb-463a-904e-1fc53d630342","process_id":"52698","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","$i=0; Get-Content .visual-check/hosted-check.mjs | ForEach-Object {$i++; if($i -gt 78){\"$i $_\"}}; git grep -n -i -E 'up to date|sync-status|checking' -- src; Get-Content src/App.tsx; Get-Content src/data/ingest.ts | Select-Object -First 54"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"$i=0; Get-Content .visual-check/hosted-check.mjs | ForEach-Object {$i++; if($i -gt 78){\"$i $_\"}}; git grep -n -i -E 'up to date|sync-status|checking' -- src; Get-Content src/App.tsx; Get-Content src/data/ingest.ts | Select-Object -First 54"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"79       if(u.origin!==preview||u.pathname==='/favicon.ico') return await route.abort()\r\n80       if(u.pathname==='/api/filings'&&outages) return await route.fulfill({status:503,body:'{}'})\r\n81       const res=await read(u.pathname,route.request().headers()['if-none-match'])\r\n82       await route.fulfill(res)\r\n83     } catch {console.log('route failure',stage);await route.abort().catch(()=>{})}\r\n84   })\r\n85   const status=page.locator('.sync-status')\r\n86   async function state(rev,timeout=14000){\r\n87     stage='revision-'+rev\r\n88     const synthetic=rev===2\r\n89     await expect(status).toContainText(rev?'Revision '+rev:'Static fallback',{timeout})\r\n90     if(rev)await expect(status).toContainText('Up to date')\r\n91     stage='metrics-'+rev\r\n92     await expect(page.locator('.metric-value')).toHaveText(synthetic?['INR 1,200 lakh','INR 144 lakh','12%']:['INR 1,124.6 lakh','INR 102.3 lakh','9.1%'])\r\n93     await expect(page.locator('.quality-brief-count')).toContainText((synthetic?2:3)+' unresolved')\r\n94     await expect(page.locator('#quality-DQ-07')).toHaveCount(synthetic?0:1)\r\n95     for(const code of ['04','06'])await expect(page.locator('#quality-DQ-'+code)).toHaveCount(1)\r\n96     stage='charts-'+rev\r\n97     await expect(page.locator('.recharts-surface')).toHaveCount(2)\r\n98     await expect(page.getByText('No accounts',{exact:true})).toHaveCount(2)\r\n99     await expect(page.locator('.chart-area').getByText('Review',{exact:true})).toHaveCount(synthetic?0:2)\r\n100     const bars=[]\r\n101     for(const series of ['revenue','profit']){\r\n102       const chart=page.locator('.'+series+'-chart')\r\n103       await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(8)\r\n104       bars.push((await chart.locator('.recharts-bar-rectangle').nth(6).boundingBox()).height)\r\n105     }\r\n106     assert(bars.every(x=>synthetic?x>20:x<3))\r\n107     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))\r\n108     console.log('PASS revision',rev,'metrics warnings missing year chart heights',...bars.map(x=>x.toFixed(2)))\r\n109   }\r\n110   stage='load'\r\n111   await page.goto(preview,{timeout:50000})\r\n112   await state(1)\r\n113   await page.getByText('View financial table').click()\r\n114   const table=page.getByRole('table')\r\n115   await expect(table.getByRole('row',{name:/2024.25/})).toContainText('Unavailable')\r\n116   const before=nav\r\n117   if(process.argv.includes('--live')){\r\n118     const started=Date.now()\r\n119     await signal('PUBLISH')\r\n120     await state(2,80000)\r\n121     console.log('PASS real poll elapsed seconds',Math.round((Date.now()-started)/1000))\r\n122     assert.equal(nav,before)\r\n123     await expect(table).toBeVisible()\r\n124     await expect(table.getByRole('row',{name:/2023.24/})).toContainText('INR 720 lakh')\r\n125     outages=true\r\n126     const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))\r\n127     await resume()\r\n128     await expect(status).toContainText('Sync unavailable')\r\n129     await expect(status).toContainText('Revision 2')\r\n130     await expect(page.locator('.metric-value').first()).toContainText('1,200')\r\n131     console.log('PASS failed refresh retained revision 2')\r\n132     await page.setViewportSize({width:360,height:800})\r\n133     await page.reload()\r\n134     await state(0)\r\n135     await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href','/data/filings.json')\r\n136     const reloads=nav\r\n137     outages=false\r\n138     await resume()\r\n139     await state(2)\r\n140     console.log('PASS fallback recovery')\r\n141     await signal('RESTORE')\r\n142     await resume()\r\n143     await state(3)\r\n144     assert.equal(nav,reloads)\r\n145     await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href',/^blob:/)\r\n146     console.log('PASS restoration without reload')\r\n147   }\r\n148   assert.equal(errors,0)\r\n149   console.log('PASS browser runtime and hosted assets',cache.size)\r\n150 } catch(e) {\r\n151   console.log('FAILED stage',stage,'line',String(e.stack).match(/hosted-check.mjs:(\\d+)/)?.[1]||0)\r\n152   process.exitCode=1\r\n153 } finally {\r\n154   if(browser)await browser.close()\r\n155   process.stdin.destroy()\r\n156 }\r\nsrc/data/sync.ts:9:  | { state: 'ready'; snapshot: Snapshot; sync: 'checking' | 'current' | 'offline' }\nsrc/data/sync.ts:62:    if (snapshot) update({ state: 'ready', snapshot, sync: 'checking' })\nsrc/main.tsx:32:          <p className={'sync-status' + (sync === 'offline' ? ' offline' : '')} role=\"status\">\nsrc/main.tsx:36:            {' · '}{sync === 'checking' ? 'Checking for updates…' : sync === 'current' ? 'Up to date'\nsrc/style.css:50:.sync-status { margin-top: 12px; color: var(--teal-dark); font-size: 14px; font-weight: 600; text-wrap: pretty; }\nsrc/style.css:51:.sync-status.offline { color: var(--warning); }\nGet-Content: \r\nLine |\r\n  16 |  … to date|sync-status|checking' -- src; Get-Content src/App.tsx; Get-Co …\r\n     |                                          ~~~~~~~~~~~~~~~~~~~~~~~\r\n     | Cannot find path 'D:\\Projects\\FileSure Assessment\\src\\App.tsx' because it does not exist.\r\nimport { datasetSchema, filingSchema, financialYearLabel, financialYearStart, normalizeDate, toInr } from './schema.js'\r\nimport type { Dataset, Evidence, IngestionResult, Issue, Period, SourceRow } from './types.js'\r\nimport { hasLossyJsonNumber } from './jsonNumbers.js'\r\n\r\nconst MAX_JSON_LENGTH = 5_000_000\r\n\r\nexport function ingestJson(text: string): IngestionResult {\r\n  if (!text.trim()) return { ok: false, reason: 'No data was provided.' }\r\n  if (text.length > MAX_JSON_LENGTH) return { ok: false, reason: 'The JSON exceeds the supported size.' }\r\n  try {\r\n    if (hasLossyJsonNumber(text)) return { ok: false, reason: 'A JSON number exceeds supported decimal precision.' }\r\n    return ingestDataset(JSON.parse(text) as unknown)\r\n  } catch {\r\n    return { ok: false, reason: 'The input is not valid JSON.' }\r\n  }\r\n}\r\n\r\nfunction indexes(records: Evidence[]): number[] {\r\n  return [...new Set(records)].flatMap(r => r.sources.map(s => s.index)).sort((a, b) => a - b)\r\n}\r\n\r\nfunction compareText(a: string, b: string): number {\r\n  return a < b ? -1 : a > b ? 1 : 0\r\n}\r\n\r\nexport function ingestDataset(input: unknown): IngestionResult {\r\n  const root = datasetSchema.safeParse(input)\r\n  if (!root.success) return { ok: false, reason: 'Expected a company name and an array of filings.' }\r\n  const { company, note, filings } = root.data\r\n  const issues: Issue[] = []\r\n  const rejected: Dataset['rejected'] = []\r\n  const invalidAccountYears = new Set<string>()\r\n  const groups = new Map<string, Map<string, Evidence>>()\r\n  const add = (issue: Issue) => { issues.push(issue) }\r\n  let previous: Evidence | null = null\r\n  const outOfOrder: Evidence[] = []\r\n  const localDates: Evidence[] = []\r\n  const nonLakh: Evidence[] = []\r\n  function reject(raw: unknown, index: number, message: string) {\r\n    rejected.push({ index, raw })\r\n    const years: string[] = []\r\n    if (typeof raw === 'object' && raw !== null && 'form' in raw && raw.form === 'Accounts' &&\r\n      'financial_year' in raw && typeof raw.financial_year === 'string' && financialYearStart(raw.financial_year) !== null) {\r\n      invalidAccountYears.add(raw.financial_year)\r\n      years.push(raw.financial_year)\r\n    }\r\n    add({ code: 'invalid-record', kind: 'error', message, indexes: [index], years })\r\n  }\r\n\r\n  filings.forEach((raw, offset) => {\r\n    const index = offset + 1\r\n    const parsed = filingSchema.safeParse(raw)\r\n    if (!parsed.success) {\r\n      reject(raw, index, 'A filing has missing or unsupported fields and was excluded.')\r\n","exit_code":0,"duration":{"secs":1,"nanos":460713100}},"started_at_ms":1798534304337,"completed_at_ms":1798534305969}}
~~~~~~~~~~~~~~~~~~~~~~~~

## Record 1411

2026-12-29T08:51:45.985Z · Output

`exec` · `call_6dfcfb6e9db84651b8c0d56e67047fd4`

~~~~
Script completed
Wall time 1.7 seconds
Output:

~~~~

~~~~~~~~~~~~~~~~~~~~~~~~
79       if(u.origin!==preview||u.pathname==='/favicon.ico') return await route.abort()
80       if(u.pathname==='/api/filings'&&outages) return await route.fulfill({status:503,body:'{}'})
81       const res=await read(u.pathname,route.request().headers()['if-none-match'])
82       await route.fulfill(res)
83     } catch {console.log('route failure',stage);await route.abort().catch(()=>{})}
84   })
85   const status=page.locator('.sync-status')
86   async function state(rev,timeout=14000){
87     stage='revision-'+rev
88     const synthetic=rev===2
89     await expect(status).toContainText(rev?'Revision '+rev:'Static fallback',{timeout})
90     if(rev)await expect(status).toContainText('Up to date')
91     stage='metrics-'+rev
92     await expect(page.locator('.metric-value')).toHaveText(synthetic?['INR 1,200 lakh','INR 144 lakh','12%']:['INR 1,124.6 lakh','INR 102.3 lakh','9.1%'])
93     await expect(page.locator('.quality-brief-count')).toContainText((synthetic?2:3)+' unresolved')
94     await expect(page.locator('#quality-DQ-07')).toHaveCount(synthetic?0:1)
95     for(const code of ['04','06'])await expect(page.locator('#quality-DQ-'+code)).toHaveCount(1)
96     stage='charts-'+rev
97     await expect(page.locator('.recharts-surface')).toHaveCount(2)
98     await expect(page.getByText('No accounts',{exact:true})).toHaveCount(2)
99     await expect(page.locator('.chart-area').getByText('Review',{exact:true})).toHaveCount(synthetic?0:2)
100     const bars=[]
101     for(const series of ['revenue','profit']){
102       const chart=page.locator('.'+series+'-chart')
103       await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(8)
104       bars.push((await chart.locator('.recharts-bar-rectangle').nth(6).boundingBox()).height)
105     }
106     assert(bars.every(x=>synthetic?x>20:x<3))
107     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
108     console.log('PASS revision',rev,'metrics warnings missing year chart heights',...bars.map(x=>x.toFixed(2)))
109   }
110   stage='load'
111   await page.goto(preview,{timeout:50000})
112   await state(1)
113   await page.getByText('View financial table').click()
114   const table=page.getByRole('table')
115   await expect(table.getByRole('row',{name:/2024.25/})).toContainText('Unavailable')
116   const before=nav
117   if(process.argv.includes('--live')){
118     const started=Date.now()
119     await signal('PUBLISH')
120     await state(2,80000)
121     console.log('PASS real poll elapsed seconds',Math.round((Date.now()-started)/1000))
122     assert.equal(nav,before)
123     await expect(table).toBeVisible()
124     await expect(table.getByRole('row',{name:/2023.24/})).toContainText('INR 720 lakh')
125     outages=true
126     const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))
127     await resume()
128     await expect(status).toContainText('Sync unavailable')
129     await expect(status).toContainText('Revision 2')
130     await expect(page.locator('.metric-value').first()).toContainText('1,200')
131     console.log('PASS failed refresh retained revision 2')
132     await page.setViewportSize({width:360,height:800})
133     await page.reload()
134     await state(0)
135     await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href','/data/filings.json')
136     const reloads=nav
137     outages=false
138     await resume()
139     await state(2)
140     console.log('PASS fallback recovery')
141     await signal('RESTORE')
142     await resume()
143     await state(3)
144     assert.equal(nav,reloads)
145     await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href',/^blob:/)
146     console.log('PASS restoration without reload')
147   }
148   assert.equal(errors,0)
149   console.log('PASS browser runtime and hosted assets',cache.size)
150 } catch(e) {
151   console.log('FAILED stage',stage,'line',String(e.stack).match(/hosted-check.mjs:(\d+)/)?.[1]||0)
152   process.exitCode=1
153 } finally {
154   if(browser)await browser.close()
155   process.stdin.destroy()
156 }
src/data/sync.ts:9:  | { state: 'ready'; snapshot: Snapshot; sync: 'checking' | 'current' | 'offline' }
src/data/sync.ts:62:    if (snapshot) update({ state: 'ready', snapshot, sync: 'checking' })
src/main.tsx:32:          <p className={'sync-status' + (sync === 'offline' ? ' offline' : '')} role="status">
src/main.tsx:36:            {' · '}{sync === 'checking' ? 'Checking for updates…' : sync === 'current' ? 'Up to date'
src/style.css:50:.sync-status { margin-top: 12px; color: var(--teal-dark); font-size: 14px; font-weight: 600; text-wrap: pretty; }
src/style.css:51:.sync-status.offline { color: var(--warning); }
Get-Content: 
Line |
  16 |  … to date|sync-status|checking' -- src; Get-Content src/App.tsx; Get-Co …
     |                                          ~~~~~~~~~~~~~~~~~~~~~~~
     | Cannot find path 'D:\Projects\FileSure Assessment\src\App.tsx' because it does not exist.
import { datasetSchema, filingSchema, financialYearLabel, financialYearStart, normalizeDate, toInr } from './schema.js'
import type { Dataset, Evidence, IngestionResult, Issue, Period, SourceRow } from './types.js'
import { hasLossyJsonNumber } from './jsonNumbers.js'

const MAX_JSON_LENGTH = 5_000_000

export function ingestJson(text: string): IngestionResult {
  if (!text.trim()) return { ok: false, reason: 'No data was provided.' }
  if (text.length > MAX_JSON_LENGTH) return { ok: false, reason: 'The JSON exceeds the supported size.' }
  try {
    if (hasLossyJsonNumber(text)) return { ok: false, reason: 'A JSON number exceeds supported decimal precision.' }
    return ingestDataset(JSON.parse(text) as unknown)
  } catch {
    return { ok: false, reason: 'The input is not valid JSON.' }
  }
}

function indexes(records: Evidence[]): number[] {
  return [...new Set(records)].flatMap(r => r.sources.map(s => s.index)).sort((a, b) => a - b)
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function ingestDataset(input: unknown): IngestionResult {
  const root = datasetSchema.safeParse(input)
  if (!root.success) return { ok: false, reason: 'Expected a company name and an array of filings.' }
  const { company, note, filings } = root.data
  const issues: Issue[] = []
  const rejected: Dataset['rejected'] = []
  const invalidAccountYears = new Set<string>()
  const groups = new Map<string, Map<string, Evidence>>()
  const add = (issue: Issue) => { issues.push(issue) }
  let previous: Evidence | null = null
  const outOfOrder: Evidence[] = []
  const localDates: Evidence[] = []
  const nonLakh: Evidence[] = []
  function reject(raw: unknown, index: number, message: string) {
    rejected.push({ index, raw })
    const years: string[] = []
    if (typeof raw === 'object' && raw !== null && 'form' in raw && raw.form === 'Accounts' &&
      'financial_year' in raw && typeof raw.financial_year === 'string' && financialYearStart(raw.financial_year) !== null) {
      invalidAccountYears.add(raw.financial_year)
      years.push(raw.financial_year)
    }
    add({ code: 'invalid-record', kind: 'error', message, indexes: [index], years })
  }

  filings.forEach((raw, offset) => {
    const index = offset + 1
    const parsed = filingSchema.safeParse(raw)
    if (!parsed.success) {
      reject(raw, index, 'A filing has missing or unsupported fields and was excluded.')

~~~~~~~~~~~~~~~~~~~~~~~~

## Record 1412

2026-12-29T08:52:02.120Z · Call

`exec` · `call_1658e74041c54ef19dda833e161ea20a`

~~~~
await eval(load('r'))(`Get-Content src/main.tsx; Get-Content .visual-check/hosted-sample.json -TotalCount 1 | ForEach-Object {$_.Length}; git status --short`)

~~~~

## Record 1413

2026-12-29T08:52:03.620Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:52:03.620Z","ordinal":3866,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-6b0ed333-af82-4221-bf09-f45d2c1ded20","process_id":"81118","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","Get-Content src/main.tsx; Get-Content .visual-check/hosted-sample.json -TotalCount 1 | ForEach-Object {$_.Length}; git status --short"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"Get-Content src/main.tsx; Get-Content .visual-check/hosted-sample.json -TotalCount 1 | ForEach-Object {$_.Length}; git status --short"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"import { StrictMode, useEffect, useMemo, useState } from 'react'\r\nimport { createRoot } from 'react-dom/client'\r\nimport { ArrowUpRight } from 'lucide-react'\r\nimport { baselinePath, startSync, type LoadState } from './data/sync'\r\nimport { financialStory } from './lib/financials'\r\nimport { BrandMark, Header } from './features/company-story/Header'\r\nimport { Overview } from './features/company-story/Overview'\r\nimport { Performance } from './features/company-story/Performance'\r\nimport { Journey } from './features/company-story/Journey'\r\nimport { Quality } from './features/company-story/Quality'\r\nimport './style.css'\r\n\r\ntype Ready = Extract<LoadState, { state: 'ready' }>\r\n\r\nfunction CompanyProfile({ snapshot, sync }: Ready) {\r\n  const { data, meta, source } = snapshot\r\n  const story = useMemo(() => financialStory(data.periods), [data.periods])\r\n  // Keep the evidence link pinned to the displayed bytes, even after a later publication.\r\n  const [sourceUrl, setSourceUrl] = useState<string>()\r\n  useEffect(() => {\r\n    if (!meta) return\r\n    const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }))\r\n    setSourceUrl(url)\r\n    return () => URL.revokeObjectURL(url)\r\n  }, [meta, source])\r\n  return (\r\n    <>\r\n      <a className=\"skip-link\" href=\"#main-content\">Skip to content</a>\r\n      <Header />\r\n      <main id=\"main-content\" className=\"page-width main-content\">\r\n        <Overview data={data}>\r\n          <p className={'sync-status' + (sync === 'offline' ? ' offline' : '')} role=\"status\">\r\n            {meta ? <>Revision {meta.revision} · Published <time dateTime={meta.publishedAt}>\r\n              {new Date(meta.publishedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC\r\n            </time></> : 'Original assessment dataset · Static fallback'}\r\n            {' · '}{sync === 'checking' ? 'Checking for updates…' : sync === 'current' ? 'Up to date'\r\n              : meta ? 'Sync unavailable. Showing the last verified revision. Retrying automatically.'\r\n                : 'Published data unavailable. Retrying automatically.'}\r\n          </p>\r\n        </Overview>\r\n        <Performance data={data} story={story} />\r\n        <Journey data={data} story={story} />\r\n        <Quality data={data} />\r\n      </main>\r\n      <footer className=\"site-footer\">\r\n        <div className=\"page-width footer-inner\">\r\n          <span className=\"footer-brand\"><BrandMark /> FileSure <span>Company intelligence</span></span>\r\n          <a href={meta ? sourceUrl : baselinePath} target=\"_blank\" rel=\"noreferrer\">View source JSON <ArrowUpRight size={15} /></a>\r\n        </div>\r\n      </footer>\r\n    </>\r\n  )\r\n}\r\n\r\nfunction App() {\r\n  const [load, setLoad] = useState<LoadState>({ state: 'loading' })\r\n  useEffect(() => startSync(setLoad), [])\r\n\r\n  if (load.state === 'ready') return <CompanyProfile {...load} />\r\n  return (\r\n    <main className=\"page-width state-screen\">\r\n      <div className=\"brand\"><BrandMark /> FileSure</div>\r\n      {load.state === 'loading' ? <p role=\"status\">Loading source filings…</p>\r\n        : <><h1>Source unavailable</h1><p role=\"alert\">The source file could not be loaded.</p>\r\n          <button className=\"retry-button\" onClick={() => window.location.reload()}>Try again</button></>}\r\n    </main>\r\n  )\r\n}\r\n\r\ncreateRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)\r\n3060\r\n M BACKEND-REPORT.md\n","exit_code":0,"duration":{"secs":1,"nanos":296498100}},"started_at_ms":1798534322153,"completed_at_ms":1798534323620}}
~~~~

## Record 1414

2026-12-29T08:52:04.253Z · Output

`exec` · `call_1658e74041c54ef19dda833e161ea20a`

~~~~
Script completed
Wall time 2.1 seconds
Output:

~~~~

~~~~
import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight } from 'lucide-react'
import { baselinePath, startSync, type LoadState } from './data/sync'
import { financialStory } from './lib/financials'
import { BrandMark, Header } from './features/company-story/Header'
import { Overview } from './features/company-story/Overview'
import { Performance } from './features/company-story/Performance'
import { Journey } from './features/company-story/Journey'
import { Quality } from './features/company-story/Quality'
import './style.css'

type Ready = Extract<LoadState, { state: 'ready' }>

function CompanyProfile({ snapshot, sync }: Ready) {
  const { data, meta, source } = snapshot
  const story = useMemo(() => financialStory(data.periods), [data.periods])
  // Keep the evidence link pinned to the displayed bytes, even after a later publication.
  const [sourceUrl, setSourceUrl] = useState<string>()
  useEffect(() => {
    if (!meta) return
    const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }))
    setSourceUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [meta, source])
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      <main id="main-content" className="page-width main-content">
        <Overview data={data}>
          <p className={'sync-status' + (sync === 'offline' ? ' offline' : '')} role="status">
            {meta ? <>Revision {meta.revision} · Published <time dateTime={meta.publishedAt}>
              {new Date(meta.publishedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC
            </time></> : 'Original assessment dataset · Static fallback'}
            {' · '}{sync === 'checking' ? 'Checking for updates…' : sync === 'current' ? 'Up to date'
              : meta ? 'Sync unavailable. Showing the last verified revision. Retrying automatically.'
                : 'Published data unavailable. Retrying automatically.'}
          </p>
        </Overview>
        <Performance data={data} story={story} />
        <Journey data={data} story={story} />
        <Quality data={data} />
      </main>
      <footer className="site-footer">
        <div className="page-width footer-inner">
          <span className="footer-brand"><BrandMark /> FileSure <span>Company intelligence</span></span>
          <a href={meta ? sourceUrl : baselinePath} target="_blank" rel="noreferrer">View source JSON <ArrowUpRight size={15} /></a>
        </div>
      </footer>
    </>
  )
}

function App() {
  const [load, setLoad] = useState<LoadState>({ state: 'loading' })
  useEffect(() => startSync(setLoad), [])

  if (load.state === 'ready') return <CompanyProfile {...load} />
  return (
    <main className="page-width state-screen">
      <div className="brand"><BrandMark /> FileSure</div>
      {load.state === 'loading' ? <p role="status">Loading source filings…</p>
        : <><h1>Source unavailable</h1><p role="alert">The source file could not be loaded.</p>
          <button className="retry-button" onClick={() => window.location.reload()}>Try again</button></>}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
3060
 M BACKEND-REPORT.md

~~~~

## Record 1415

2026-12-29T08:52:24.236Z · Call

`exec` · `call_955bebcc365146c59256adae7ea18452`

~~~~
store('replay',load('harness')
.replace("let stage='boot'","let replay=1, page, stage='boot'")
.replace('const page=await','page=await')
.replace('const {stdout}=await run','const then=Date.now();const {stdout}=await run')
.replace("console.log('API',status","console.log('API ms',Date.now()-then,status")
.replace("assert.equal(raw.headers['x-filings-revision'],'1')","assert.equal(raw.headers['x-filings-revision'],'3')")
.replace("await page.route('**/*'",`page.on('requestfailed', r=>{if(r.url().endsWith('/api/filings')) console.log('API request failed',stage)})
  await page.route('**/*'`)
.replace("      const res=await read",`      if(u.pathname==='/api/filings'&&replay){
        const body=replay===1?baseline:sample
        const sha=digest(body)
        const headers={'content-type':'application/json','x-filings-revision':String(replay),'x-filings-sha256':sha,'x-filings-published-at':replay===1?'2026-12-28T20:20:25.067Z':'2026-12-28T20:21:25.067Z',etag:'W/"'+replay+'-'+sha+'"'}
        console.log('Replay bytes',replay,'conditional',!!route.request().headers()['if-none-match'])
        return await route.fulfill({status:200,body,headers})
      }
      const res=await read`)
.replace("  await page.goto(preview","  await page.clock.install()\n  await page.goto(preview")
.replace("    await signal('PUBLISH')","    replay=2;await page.clock.fastForward(61000)")
.replace("await state(2,80000)","await state(2,10000)")
.replace("real poll elapsed seconds","replayed update with clock advanced, seconds")
.replace("    await signal('RESTORE')\n    await resume()\n    await state(3)",`    replay=0
    const go=Date.now()
    await state(3,150000)
    console.log('Live automatic restoration after seconds', Math.round((Date.now()-go)/1000))`)
.replace("  console.log('FAILED stage'",`  if(page)console.log('observed status', (await page.locator('.sync-status').textContent({timeout:1000}).catch(()=>''))?.slice(0,130))
  console.log('FAILED stage'`))
text(await tools.apply_patch(`*** Begin Patch\n*** Add File: .visual-check/hosted-replay.mjs\n${load('replay').split('\n').map(x=>'+'+x).join('\n')}\n*** End Patch`))

~~~~

## Record 1416

2026-12-29T08:52:24.641Z · FileChange

~~~~json
{"timestamp":"2026-12-29T08:52:24.641Z","ordinal":3879,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"FileChange","id":"exec-30793f15-4e62-4bf2-af53-1bdb7c5dc840","changes":{"D:\\Projects\\FileSure Assessment\\.visual-check\\hosted-replay.mjs":{"type":"add","content":"import { chromium, expect } from '@playwright/test'\nimport { execFile } from 'node:child_process'\nimport { promisify } from 'node:util'\nimport { createHash } from 'node:crypto'\nimport { readFileSync } from 'node:fs'\nimport { join } from 'node:path'\nimport assert from 'node:assert/strict'\nimport { createInterface } from 'node:readline'\nconst vc = join(process.env.LOCALAPPDATA, 'FileSurePreview','vercel.exe')\nconst preview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\nconst run = promisify(execFile)\nconst digest=body=>createHash('sha256').update(body).digest('hex')\nconst baseline = readFileSync('filings.json')\nconst sample = readFileSync('.visual-check/hosted-sample.json')\nlet replay=1, page, stage='boot', nav=0, outages=false,errors=0\nconst cache=new Map()\nconst lines=createInterface({input:process.stdin})[Symbol.asyncIterator]()\nasync function signal(name){\n  stage=name\n  console.log(name)\n  const reply=await lines.next()\n  assert.equal(reply.value,'ok')\n}\nasync function read(path,tag) {\n  assert(/^\\/(?:assets\\/[\\w.-]+|data\\/filings.json|api\\/filings)?$/.test(path))\n  if(cache.has(path))return cache.get(path)\n  const args=['curl',path,'--deployment',preview,'--','-sS','-i','--max-time','15']\n  if(tag) {\n    assert(/^W\\/\"\\d+-[0-9a-f]{64}\"$/.test(tag))\n    args.push('-H','If-None-Match: '+tag)\n  }\n  const then=Date.now();const {stdout}=await run(vc,args,{encoding:'buffer',maxBuffer:2000000,timeout:25000, windowsHide:true})\n  const split=stdout.indexOf('\\r\\n\\r\\n')\n  assert(split>0)\n  const head=stdout.subarray(0,split).toString('latin1').split('\\r\\n')\n  const status=Number(head.shift().split(' ')[1])\n  const body=stdout.subarray(split+4)\n  const headers={}\n  for(const line of head) {\n    const name=line.split(':')[0].toLowerCase()\n    if(['content-type','cache-control','etag','x-filings-revision','x-filings-sha256','x-filings-published-at'].includes(name))\n      headers[name]=line.slice(name.length+1).trim()\n  }\n  if(path==='/api/filings'){\n    console.log('API ms',Date.now()-then,status,Number(headers['x-filings-revision']||0),'conditional',!!tag,'matchingETag',!!tag&&tag===headers.etag)\n    if(status===304)assert(tag&&tag===headers.etag)\n    else {\n      assert.equal(status,200)\n      assert.equal(digest(body),headers['x-filings-sha256'])\n      assert(body.equals(headers['x-filings-revision']==='2'?sample:baseline))\n    }\n  } else {\n    assert.equal(status,200)\n    if(path==='/data/filings.json')assert(body.equals(baseline))\n    assert(!/FILESURE_(PUBLISHER|READER)_URL|postgresql:\\/\\/|BEGIN (?:CERTIFICATE|PRIVATE KEY)/.test(body.toString()))\n    cache.set(path,{status,headers,body})\n  }\n  return {status,headers,body}\n}\nlet browser\ntry {\n  stage='origin'\n  const html=(await read('/')).body.toString()\n  const paths=Array.from(new Set(html.match(/\\/assets\\/[\\w.-]+/g)))\n  console.log('asset count',paths.length)\n  assert(paths.length>=3)\n  await Promise.all([...paths,'/data/filings.json'].map(p=>read(p)))\n  const raw=await read('/api/filings')\n  assert.equal(raw.headers['x-filings-revision'],'3')\n  stage='conditional'\n  assert.equal((await read('/api/filings',raw.headers.etag)).status,304)\n  browser=await chromium.launch()\n  page=await browser.newPage({viewport:{width:1440,height:930},reducedMotion:'reduce'})\n  page.on('pageerror',()=>errors++)\n  page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})\n  page.on('requestfailed', r=>{if(r.url().endsWith('/api/filings')) console.log('API request failed',stage)})\n  await page.route('**/*',async route=>{\n    try {\n      const u=new URL(route.request().url())\n      if(u.origin!==preview||u.pathname==='/favicon.ico') return await route.abort()\n      if(u.pathname==='/api/filings'&&outages) return await route.fulfill({status:503,body:'{}'})\n      if(u.pathname==='/api/filings'&&replay){\n        const body=replay===1?baseline:sample\n        const sha=digest(body)\n        const headers={'content-type':'application/json','x-filings-revision':String(replay),'x-filings-sha256':sha,'x-filings-published-at':replay===1?'2026-12-28T20:20:25.067Z':'2026-12-28T20:21:25.067Z',etag:'W/\"'+replay+'-'+sha+'\"'}\n        console.log('Replay bytes',replay,'conditional',!!route.request().headers()['if-none-match'])\n        return await route.fulfill({status:200,body,headers})\n      }\n      const res=await read(u.pathname,route.request().headers()['if-none-match'])\n      await route.fulfill(res)\n    } catch {console.log('route failure',stage);await route.abort().catch(()=>{})}\n  })\n  const status=page.locator('.sync-status')\n  async function state(rev,timeout=14000){\n    stage='revision-'+rev\n    const synthetic=rev===2\n    await expect(status).toContainText(rev?'Revision '+rev:'Static fallback',{timeout})\n    if(rev)await expect(status).toContainText('Up to date')\n    stage='metrics-'+rev\n    await expect(page.locator('.metric-value')).toHaveText(synthetic?['INR 1,200 lakh','INR 144 lakh','12%']:['INR 1,124.6 lakh','INR 102.3 lakh','9.1%'])\n    await expect(page.locator('.quality-brief-count')).toContainText((synthetic?2:3)+' unresolved')\n    await expect(page.locator('#quality-DQ-07')).toHaveCount(synthetic?0:1)\n    for(const code of ['04','06'])await expect(page.locator('#quality-DQ-'+code)).toHaveCount(1)\n    stage='charts-'+rev\n    await expect(page.locator('.recharts-surface')).toHaveCount(2)\n    await expect(page.getByText('No accounts',{exact:true})).toHaveCount(2)\n    await expect(page.locator('.chart-area').getByText('Review',{exact:true})).toHaveCount(synthetic?0:2)\n    const bars=[]\n    for(const series of ['revenue','profit']){\n      const chart=page.locator('.'+series+'-chart')\n      await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(8)\n      bars.push((await chart.locator('.recharts-bar-rectangle').nth(6).boundingBox()).height)\n    }\n    assert(bars.every(x=>synthetic?x>20:x<3))\n    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))\n    console.log('PASS revision',rev,'metrics warnings missing year chart heights',...bars.map(x=>x.toFixed(2)))\n  }\n  stage='load'\n  await page.clock.install()\n  await page.goto(preview,{timeout:50000})\n  await state(1)\n  await page.getByText('View financial table').click()\n  const table=page.getByRole('table')\n  await expect(table.getByRole('row',{name:/2024.25/})).toContainText('Unavailable')\n  const before=nav\n  if(process.argv.includes('--live')){\n    const started=Date.now()\n    replay=2;await page.clock.fastForward(61000)\n    await state(2,10000)\n    console.log('PASS replayed update with clock advanced, seconds',Math.round((Date.now()-started)/1000))\n    assert.equal(nav,before)\n    await expect(table).toBeVisible()\n    await expect(table.getByRole('row',{name:/2023.24/})).toContainText('INR 720 lakh')\n    outages=true\n    const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))\n    await resume()\n    await expect(status).toContainText('Sync unavailable')\n    await expect(status).toContainText('Revision 2')\n    await expect(page.locator('.metric-value').first()).toContainText('1,200')\n    console.log('PASS failed refresh retained revision 2')\n    await page.setViewportSize({width:360,height:800})\n    await page.reload()\n    await state(0)\n    await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href','/data/filings.json')\n    const reloads=nav\n    outages=false\n    await resume()\n    await state(2)\n    console.log('PASS fallback recovery')\n    replay=0\n    const go=Date.now()\n    await state(3,150000)\n    console.log('Live automatic restoration after seconds', Math.round((Date.now()-go)/1000))\n    assert.equal(nav,reloads)\n    await expect(page.getByRole('link',{name:'View source JSON'})).toHaveAttribute('href',/^blob:/)\n    console.log('PASS restoration without reload')\n  }\n  assert.equal(errors,0)\n  console.log('PASS browser runtime and hosted assets',cache.size)\n} catch(e) {\n  if(page)console.log('observed status', (await page.locator('.sync-status').textContent({timeout:1000}).catch(()=>''))?.slice(0,130))\n  console.log('FAILED stage',stage,'line',String(e.stack).match(/hosted-check.mjs:(\\d+)/)?.[1]||0)\n  process.exitCode=1\n} finally {\n  if(browser)await browser.close()\n  process.stdin.destroy()\n}\n"}},"status":"completed","stdout":"Success. Updated the following files:\nA .visual-check/hosted-replay.mjs\n","stderr":""},"started_at_ms":1798534344268,"completed_at_ms":1798534344640}}
~~~~

## Record 1417

2026-12-29T08:52:24.672Z · Output

`exec` · `call_955bebcc365146c59256adae7ea18452`

~~~~
Script completed
Wall time 0.4 seconds
Output:

~~~~

~~~~
{}
~~~~

## Record 1418

2026-12-29T08:52:32.831Z · Call

`exec` · `call_70291b09230a4a6f9fa51893bd116057`

~~~~
// @exec: {"yield_time_ms": 1}
await eval(load("py"))(load('api')+`r=current()
assert r[0]==3 and r[2].encode()==base
assert call()[2]==base
assert hashlib.sha256(Path('.visual-check/hosted-sample.json').read_bytes()).hexdigest()=='70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985'
`, 'Allow read-only verification of restored revision 3 and the preview browser recovery test, replaying earlier snapshot bytes locally without further database writes?',`node .visual-check/hosted-replay.mjs --live`,{yield_time_ms:1000})

~~~~

## Record 1419

2026-12-29T08:52:32.887Z · Output

`exec` · `call_70291b09230a4a6f9fa51893bd116057`

~~~~
Script running with cell ID 31
Wall time 0.0 seconds
Output:

~~~~

## Record 1420

2026-12-29T08:52:38.416Z · Call

`exec` · `call_e467d4d49029462b861a34ae0997c823`

~~~~
text(await tools.apply_patch(`*** Begin Patch
*** Update File: README.md
@@
-and limitations. The backend has only been tested locally.
+and limitations. The [hosted verification report](./HOSTED-VERIFICATION.md)
+covers the isolated Supabase database and protected Vercel preview.
@@
-For a future isolated preview, the repository root includes both the Vite
+For the isolated preview, the repository root includes both the Vite
*** End Patch`))

~~~~

## Record 1421

2026-12-29T08:52:38.836Z · FileChange

~~~~json
{"timestamp":"2026-12-29T08:52:38.836Z","ordinal":3890,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"FileChange","id":"exec-c3d16611-24f6-4816-8a65-63201586ace1","changes":{"D:\\Projects\\FileSure Assessment\\README.md":{"type":"update","unified_diff":"@@ -10,3 +10,4 @@\n report](./BACKEND-REPORT.md) for provisioning, safe publication, local testing\n-and limitations. The backend has only been tested locally.\n+and limitations. The [hosted verification report](./HOSTED-VERIFICATION.md)\n+covers the isolated Supabase database and protected Vercel preview.\n \n@@ -120,3 +121,3 @@\n \n-For a future isolated preview, the repository root includes both the Vite\n+For the isolated preview, the repository root includes both the Vite\n project and the Vercel Function. Configure only the reader connection in the\n","move_path":null}},"status":"completed","stdout":"Success. Updated the following files:\nM README.md\n","stderr":""},"started_at_ms":1798534358474,"completed_at_ms":1798534358836}}
~~~~

## Record 1422

2026-12-29T08:58:08.265Z · Output

`exec` · `call_e467d4d49029462b861a34ae0997c823`

~~~~
Script completed
Wall time 0.4 seconds
Output:

~~~~

~~~~
{}
~~~~

## Record 1423

2026-12-29T08:58:17.375Z · Call

`wait` · `call_3d0873788c794a0f82d61fc9162bb2cc`

~~~~
{"cell_id":"31","yield_time_ms":1000}
~~~~

## Record 1424

2026-12-29T08:58:18.406Z · Output

`wait` · `call_3d0873788c794a0f82d61fc9162bb2cc`

~~~~
Script running with cell ID 31
Wall time 1.0 seconds
Output:

~~~~

## Record 1425

2026-12-29T08:58:21.879Z · Call

`wait` · `call_bcf6c80b92bb4706ac1e7a6ead383d7b`

~~~~
{"cell_id":"31","yield_time_ms":1000}
~~~~

## Record 1426

2026-12-29T08:58:21.923Z · Output

`wait` · `call_bcf6c80b92bb4706ac1e7a6ead383d7b`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
Reader verified revision 3 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c
Preview GET /api/filings 200 revision 3 size 3164 exact baseline True
asset count 4

~~~~

~~~~
63699
~~~~

## Record 1427

2026-12-29T08:58:25.289Z · Call

`exec` · `call_519c231754ca4a5d80dd53ad2aa89f3c`

~~~~
await eval(load('poll'))(63699,1000)

~~~~

## Record 1428

2026-12-29T08:58:30.336Z · Output

`exec` · `call_519c231754ca4a5d80dd53ad2aa89f3c`

~~~~
Script completed
Wall time 5.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"f6ba98","wall_time_seconds":5.0072067,"session_id":63699,"original_token_count":61,"output":"API ms 3976 200 3 conditional false matchingETag false\nAPI ms 2792 304 0 conditional true matchingETag true\nReplay bytes 1 conditional false\nPASS revision 1 metrics warnings missing year chart heights 1.38 0.65\nReplay bytes 2 conditional true\n"}
~~~~

## Record 1429

2026-12-29T08:58:37.209Z · Call

`exec` · `call_061c990ee889436a88945968da83048d`

~~~~
await eval(load("poll"))(63699,5000)

~~~~

## Record 1430

2026-12-29T08:58:42.251Z · Output

`exec` · `call_061c990ee889436a88945968da83048d`

~~~~
Script completed
Wall time 5.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"b5c543","wall_time_seconds":5.0046166,"session_id":63699,"original_token_count":91,"output":"PASS revision 2 metrics warnings missing year chart heights 111.60 40.12\nPASS replayed update with clock advanced, seconds 0\nPASS failed refresh retained revision 2\nPASS revision 0 metrics warnings missing year chart heights 1.10 0.52\nReplay bytes 2 conditional false\nPASS revision 2 metrics warnings missing year chart heights 88.80 32.30\nPASS fallback recovery\n"}
~~~~

## Record 1431

2026-12-29T08:58:47.486Z · Call

`exec` · `call_47f13d3e8f924140bc3f34dc8e4e5476`

~~~~
await eval(load('r'))(`git status --short; git diff --check; git rev-parse HEAD; git show -s --format=%cI; Get-Date -Format o; Get-Content .gitattributes; git diff -- BACKEND-REPORT.md README.md`,null,{max_output_tokens:1100})

~~~~

## Record 1432

2026-12-29T08:58:49.401Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:58:49.401Z","ordinal":3919,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-39151a2d-6734-4499-9ec5-fce1c3460d24","process_id":"50105","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","git status --short; git diff --check; git rev-parse HEAD; git show -s --format=%cI; Get-Date -Format o; Get-Content .gitattributes; git diff -- BACKEND-REPORT.md README.md"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"git status --short; git diff --check; git rev-parse HEAD; git show -s --format=%cI; Get-Date -Format o; Get-Content .gitattributes; git diff -- BACKEND-REPORT.md README.md"}],"source":"unified_exec_startup","status":"completed","aggregated_output":" M BACKEND-REPORT.md\n M README.md\nwarning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\n7cd74a4819a441093f124a15357ff11fbd8b68d4\n2026-12-29T14:08:43+05:30\n2026-12-29T14:28:49.0609412+05:30\r\n# Preserve the supplied source and audit bytes across platforms.\r\n/filings.json -text\r\n/public/data/filings.json -text\r\n/verify_data.py -text\r\n/scripts/verify_data.py -text\r\n/PROJECT_SPEC.md -text\r\n/DATA-QUALITY.md -text\r\nwarning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\ndiff --git a/BACKEND-REPORT.md b/BACKEND-REPORT.md\nindex 7cd10e2..d0db690 100644\n--- a/BACKEND-REPORT.md\n+++ b/BACKEND-REPORT.md\n@@ -1,8 +1,9 @@\n # Versioned filings backend\n \n The local branch `feature/versioned-filings` starts at `5617d03`, the verified\n-static assessment on `main`. This work includes no hosted changes, AI assistant\n-or assessment submission. Hosted Supabase and Vercel verification is pending.\n+static assessment on `main`. The optional backend runs only in an isolated\n+Supabase project and protected Vercel preview. The public production site\n+remains static. See [hosted verification](./HOSTED-VERIFICATION.md) for results.\n \n ## What changes for a visitor\n \n@@ -70,8 +71,8 @@ without reader configuration returns 204 for the static preview.\n \n ## Separate account setup\n \n-These steps are for an isolated development project. They were not performed\n-on the hosted assessment. No paid resources are required for local testing.\n+These steps are for a new isolated development project. The existing preview\n+already has the migration and baseline. Do not rerun setup on it.\n \n 1. Choose an authorized development Supabase project. Check the plan before\n    provisioning anything. Run the migration once through the SQL editor as\n@@ -88,6 +89,14 @@ on the hosted assessment. No paid resources are required for local testing.\n    The driver uses unnamed queries. Keep TLS certificate checks enabled.\n    See [Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres)\n    and [database roles](https://supabase.com/docs/guides/database/postgres/roles).\n+   The [server CA module](./server/supabase-ca.ts) contains only the public\n+   Supabase Root 2021 CA. Node uses it for shared pooler hosts and retains\n+   certificate and hostname verification. Other remote hosts use Node's normal\n+   trust store. For rotation, obtain the new root from\n+   [Database Settings](https://supabase.com/docs/guides/platform/ssl-enforcement),\n+   independently verify the DER SHA-256 and update the public certificate\n+   and fingerprint test together. Recheck both restricted connections.\n+   Never disable verification or trust a certificate supplied by the peer.\n 4. Inject the following variables into the indicated server processes through\n    a secret manager or a masked prompt. Use no `VITE_` prefixes. No client\n    environment variables are needed.\n@@ -132,10 +141,8 @@ revision. The supplied baseline is always available in `filings.json`.\n Historical snapshots remain in the database. The public API serves only\n the latest one.\n \n-For a future preview, scope the reader secret to an isolated preview\n-environment. Verify the function, response headers, conditional reads,\n-anonymous access, publishing and fallback there before considering a merge.\n-Leave the existing production project settings unchanged.\n+The Vercel reader secret is scoped to Preview on `feature/versioned-filings`.\n+Keep the publisher off Vercel and leave production settings unchanged.\n \n ## Local verification\n \n@@ -177,6 +184,6 @@ filings were published externally.\n   bypasses its domain checks. The API rejects invalid snapshots on read.\n - Polling adds a delay and one request per active tab per interval. Sustained\n   load, hosted costs and provider limits remain unmeasured.\n-- The local server exercised PostgreSQL and the actual handler. Hosted Supabase\n-  pooling, Vercel routing and the production environment remain untested for\n-  this branch. Browser viewport checks do not cover every physical device.\n+- The hosted tests cover the protected preview. They do not establish public\n+  access to the dynamic backend or production readiness under sustained load.\n+  Browser viewport checks do not cover every physical device.\ndiff --git a/README.md b/README.md\nindex 443d019..a40303b 100644\n--- a/README.md\n+++ b/README.md\n@@ -8,7 +8,8 @@ The [deployment report](./DEPLOYMENT-REPORT.md) covers the static assessment on\n **Backend feature branch** — This branch adds versioned Supabase PostgreSQL\n snapshots and a read-only Vercel Function. See the [implementation and setup\n report](./BACKEND-REPORT.md) for provisioning, safe publication, local testing\n-and limitations. The backend has only been tested locally.\n+and limitations. The [hosted verification report](./HOSTED-VERIFICATION.md)\n+covers the isolated Supabase database and protected Vercel preview.\n \n ## Local development\n \n@@ -118,7 +119,7 @@ to serve that bundle with the local API adapter. Only the server reads the\n database. A static-only host can display the bundled baseline, while dynamic\n updates require the function in `api/filings.ts` and the migrated database.\n \n-For a future isolated preview, the repository root includes both the Vite\n+For the isolated preview, the repository root includes both the Vite\n project and the Vercel Function. Configure only the reader connection in the\n preview environment. Keep the publisher credential in the trusted operator\n environment. All published fields, including original evidence, are public.\n","exit_code":0,"duration":{"secs":1,"nanos":719130100}},"started_at_ms":1798534727510,"completed_at_ms":1798534729401}}
~~~~

## Record 1433

2026-12-29T08:58:49.436Z · Output

`exec` · `call_47f13d3e8f924140bc3f34dc8e4e5476`

~~~~
Script completed
Wall time 1.9 seconds
Output:

~~~~

~~~~
Warning: truncated output (original token count: 1459)
Total output lines: 104

 M BACKEND-REPORT.md
 M README.md
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
7cd74a4819a441093f124a15357ff11fbd8b68d4
2026-12-29T14:08:43+05:30
2026-12-29T14:28:49.0609412+05:30
# Preserve the supplied source and audit bytes across platforms.
/filings.json -text
/public/data/filings.json -text
/verify_data.py -text
/scripts/verify_data.py -text
/PROJECT_SPEC.md -text
/DATA-QUALITY.md -text
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
diff --git a/BACKEND-REPORT.md b/BACKEND-REPORT.md
index 7cd10e2..d0db690 100644
--- a/BACKEND-REPORT.md
+++ b/BACKEND-REPORT.md
@@ -1,8 +1,9 @@
 # Versioned filings backend
 
 The local branch `feature/versioned-filings` starts at `5617d03`, the verified
-static assessment on `main`. This work includes no hosted changes, AI assistant
-or assessment submission. Hosted Supabase and Vercel verification is pending.
+static assessment on `main`. The optional backend runs only in an isolated
+Supabase project and protected Vercel preview. The public production site
+remains static. See [hosted verification](./HOSTED-VERIFICATION.md) for results.
 
 ## What changes for a visitor
 
@@ -70,8 +71,8 @@ without reader configuration returns 204 for the static preview.
 
 ## Separate account setup
 
-These steps are for an isolated development project. They were not performed
-on the hosted assessment. No paid resources are required for local testing.
+These steps are for a new isolated development project. The existing preview
+already has the migration and baseline. Do not rerun setup on it.
 
 1. Choose an authorized development Supabase project. Check the plan before
    provisioning anything. Run the migration once through the SQL editor as
@@ -88,6 +89,14 @@ on the hosted assessment. No paid resources are required for local testing.
    The driver uses unnamed queries. Keep TLS certificate checks enabl…359 tokens truncated…hanged.
+The Vercel reader secret is scoped to Preview on `feature/versioned-filings`.
+Keep the publisher off Vercel and leave production settings unchanged.
 
 ## Local verification
 
@@ -177,6 +184,6 @@ filings were published externally.
   bypasses its domain checks. The API rejects invalid snapshots on read.
 - Polling adds a delay and one request per active tab per interval. Sustained
   load, hosted costs and provider limits remain unmeasured.
-- The local server exercised PostgreSQL and the actual handler. Hosted Supabase
-  pooling, Vercel routing and the production environment remain untested for
-  this branch. Browser viewport checks do not cover every physical device.
+- The hosted tests cover the protected preview. They do not establish public
+  access to the dynamic backend or production readiness under sustained load.
+  Browser viewport checks do not cover every physical device.
diff --git a/README.md b/README.md
index 443d019..a40303b 100644
--- a/README.md
+++ b/README.md
@@ -8,7 +8,8 @@ The [deployment report](./DEPLOYMENT-REPORT.md) covers the static assessment on
 **Backend feature branch** — This branch adds versioned Supabase PostgreSQL
 snapshots and a read-only Vercel Function. See the [implementation and setup
 report](./BACKEND-REPORT.md) for provisioning, safe publication, local testing
-and limitations. The backend has only been tested locally.
+and limitations. The [hosted verification report](./HOSTED-VERIFICATION.md)
+covers the isolated Supabase database and protected Vercel preview.
 
 ## Local development
 
@@ -118,7 +119,7 @@ to serve that bundle with the local API adapter. Only the server reads the
 database. A static-only host can display the bundled baseline, while dynamic
 updates require the function in `api/filings.ts` and the migrated database.
 
-For a future isolated preview, the repository root includes both the Vite
+For the isolated preview, the repository root includes both the Vite
 project and the Vercel Function. Configure only the reader connection in the
 preview environment. Keep the publisher credential in the trusted operator
 environment. All published fields, including original evidence, are public.

~~~~

## Record 1434

2026-12-29T08:58:52.696Z · Call

`exec` · `call_37e092ccfd454f3abd6dbba980142abd`

~~~~
await eval(load('poll'))(63699,10000)

~~~~

## Record 1435

2026-12-29T08:59:02.739Z · Output

`exec` · `call_37e092ccfd454f3abd6dbba980142abd`

~~~~
Script completed
Wall time 10.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"357fff","wall_time_seconds":10.0147621,"session_id":63699,"original_token_count":0,"output":""}
~~~~

## Record 1436

2026-12-29T08:59:06.850Z · Call

`exec` · `call_37855bef8f8e4b3191378689f6d64f21`

~~~~
await eval(load('poll'))(63699,15000)

~~~~

## Record 1437

2026-12-29T08:59:21.881Z · Output

`exec` · `call_37855bef8f8e4b3191378689f6d64f21`

~~~~
Script completed
Wall time 15.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"2b0b88","wall_time_seconds":15.0131664,"session_id":63699,"original_token_count":0,"output":""}
~~~~

## Record 1438

2026-12-29T08:59:26.043Z · Call

`exec` · `call_170ec344d51c402486c9759393ec6908`

~~~~
await eval(load('poll'))(63699,12000)

~~~~

## Record 1439

2026-12-29T08:59:34.456Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T08:59:34.456Z","ordinal":3938,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-bb705c56-3175-48cf-8fd0-f9fadb3bef69","process_id":"63699","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',path,'--deployment',preview,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\nr=current()\nassert r[0]==3 and r[2].encode()==base\nassert call()[2]==base\nassert hashlib.sha256(Path('.visual-check/hosted-sample.json').read_bytes()).hexdigest()=='70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985'\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\nnode .visual-check/hosted-replay.mjs --live"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"@'\nimport sys,os,subprocess as sp,hashlib,re,json,ssl\nfrom pathlib import Path\nfrom urllib.parse import urlsplit\nhome=Path(os.environ['LOCALAPPDATA'])/'FileSurePreview'\nsys.path.insert(0,str(home))\nimport connect as c\ndef fail(t,v,tb):\n    import traceback\n    print('Sanitized exception', t.__name__,getattr(v,'sqlstate',None),[f.lineno for f in traceback.extract_tb(tb) if f.filename=='<stdin>'])\nsys.excepthook=fail\nc.verified_ca()\nref,=[f.name.split('-')[0] for f in home.glob('*-reader.dpapi')]\ndef url(role):\n    u=c.role_url(ref,role)\n    p=urlsplit(u)\n    assert p.username=='filesure_'+role+'.'+ref and p.hostname==c.HOST and p.port==6543 and p.path=='/postgres' and not p.query and not p.fragment and p.password\n    return u\ndef connect(role):\n    p=urlsplit(url(role))\n    return c.psycopg.connect(host=p.hostname,port=p.port,user=p.username,password=p.password,dbname='postgres',sslmode='verify-full',sslrootcert=str(c.CA),connect_timeout=10,prepare_threshold=None)\ndef current():\n    with connect('reader') as db:\n        row=db.execute('select revision,digest,source from filesure.current_publication').fetchone()\n        if row: assert hashlib.sha256(row[2].encode()).hexdigest()==row[1]\n        print('Reader verified revision',row[0] if row else 'empty',row[1] if row else '',flush=True)\n        return row\ndef publish(path,expected):\n    env=os.environ.copy()\n    env['FILESURE_PUBLISHER_URL']=url('publisher')\n    r=sp.run(['node','--import','tsx','scripts/publish.ts',str(path),str(expected)],env=env,capture_output=True,timeout=30)\n    print('Node publication success',r.returncode==0,flush=True)\n    if r.returncode==0:\n        for line in r.stdout.decode().splitlines():\n            if line.startswith('Current revision'): print('Revision and review warnings',re.findall('[0-9]+',line),flush=True)\n    return r.returncode\nbase=Path('filings.json').read_bytes()\nassert hashlib.sha256(base).hexdigest()=='ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'\nvc=str(home/'vercel.exe')\nproject='filesure-company-story'\nbranch='feature/versioned-filings'\npreview='https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app'\ndef call(path='/api/filings',method='GET',etag=None,anon=False):\n    assert path.startswith('/') and not path.startswith('//')\n    cmd=['curl.exe','-q',preview+path] if anon else [vc,'curl',path,'--deployment',preview,'--']\n    args=['-sS','--max-time','15','-i','-X',method]\n    if etag: args+=['-H','If-None-Match: '+etag]\n    p=sp.run(cmd+args,capture_output=True,timeout=35,stdin=sp.DEVNULL)\n    if p.returncode or not p.stdout.startswith(b'HTTP/'):\n        print('CLI status',p.returncode,'bytes',len(p.stdout),[x for x in ['permission','not found','forbidden','invalid','token','unknown','unauthorized','missing','stdin','upgrade','protection','curl','secret','link','bypass'] if x in str(p.stderr).lower()],flush=True)\n        raise ValueError()\n    header,_,body=p.stdout.partition(b'\\r\\n\\r\\n')\n    if not _: header,_,body=p.stdout.partition(b'\\n\\n')\n    headers={s.split(':',1)[0].lower():s.split(':',1)[1].strip() for s in header.decode('latin1').splitlines() if ':' in s}\n    status=int(header.split()[1])\n    print('Anonymous' if anon else 'Preview',method,path,status,'revision',headers.get('x-filings-revision','-'),'size',len(body),'exact baseline',body==base,flush=True)\n    return status,headers,body\nr=current()\nassert r[0]==3 and r[2].encode()==base\nassert call()[2]==base\nassert hashlib.sha256(Path('.visual-check/hosted-sample.json').read_bytes()).hexdigest()=='70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985'\n\n'@ | python -\nif ($LASTEXITCODE -ne 0) {exit 1}\nnode .visual-check/hosted-replay.mjs --live"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"Reader verified revision 3 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\r\nPreview GET /api/filings 200 revision 3 size 3164 exact baseline True\r\nasset count 4\nAPI ms 3976 200 3 conditional false matchingETag false\nAPI ms 2792 304 0 conditional true matchingETag true\nReplay bytes 1 conditional false\nPASS revision 1 metrics warnings missing year chart heights 1.38 0.65\nReplay bytes 2 conditional true\nPASS revision 2 metrics warnings missing year chart heights 111.60 40.12\nPASS replayed update with clock advanced, seconds 0\nPASS failed refresh retained revision 2\nPASS revision 0 metrics warnings missing year chart heights 1.10 0.52\nReplay bytes 2 conditional false\nPASS revision 2 metrics warnings missing year chart heights 88.80 32.30\nPASS fallback recovery\nAPI ms 3352 200 3 conditional true matchingETag false\nPASS revision 3 metrics warnings missing year chart heights 1.10 0.52\nLive automatic restoration after seconds 63\nPASS restoration without reload\nPASS browser runtime and hosted assets 7\n","exit_code":0,"duration":{"secs":86,"nanos":37050500}},"started_at_ms":1798534352924,"completed_at_ms":1798534774455}}
~~~~

## Record 1440

2026-12-29T08:59:34.489Z · Output

`exec` · `call_170ec344d51c402486c9759393ec6908`

~~~~
Script completed
Wall time 8.4 seconds
Output:

~~~~

~~~~
{"chunk_id":"212f28","wall_time_seconds":8.3965985,"exit_code":0,"original_token_count":61,"output":"API ms 3352 200 3 conditional true matchingETag false\nPASS revision 3 metrics warnings missing year chart heights 1.10 0.52\nLive automatic restoration after seconds 63\nPASS restoration without reload\nPASS browser runtime and hosted assets 7\n"}
~~~~

## Record 1441

2026-12-29T09:00:16.022Z · Call

`exec` · `call_1db3095e9fb4426189705d20ef6653b9`

~~~~
text(await tools.apply_patch(`*** Begin Patch
*** Update File: BACKEND-REPORT.md
@@
-filings were published externally.
+filings were published externally during those local checks. The separate
+hosted preview test and restoration are recorded in the hosted report.
*** Add File: HOSTED-VERIFICATION.md
+# Hosted backend verification
+
+Verified on 29 December 2026 for \`feature/versioned-filings\`. The
+[protected preview](https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app/)
+uses a separate Supabase development database. The
+[tested deployment](https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app/)
+ran application commit \`7cd74a4\`. Production remains the original static
+assessment on \`main\` at \`5617d03\`.
+
+**Final published state — revision 3.** The reader and the Vercel API
+returned the same 3,164 bytes as both original files. SHA-256 was
+\`ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c\`.
+The hosted migration and initial seed were already complete when work resumed.
+Neither was repeated.
+
+## Publication and restoration
+
+| Revision | Source | Latest revenue / profit in INR lakh | Margin | Warnings |
+| --- | --- | --- | --- | --- |
+| 1 | Original assessment | 1,124.6 / 102.3 | 9.1% | 3 |
+| 2 | Temporary synthetic test | 1,200 / 144 | 12% | 2 |
+| 3 | Exact original bytes restored | 1,124.6 / 102.3 | 9.1% | 3 |
+
+The local publisher used expected revisions 1 and 2 in sequence. Revision 2
+retained the 19 supplied rows and appended two clearly identified test filings
+with later dates and explicit \`Revised\` notes. The FY 2023–24 test account
+used 720 / 68 lakh, which removed the magnitude warning for that snapshot.
+These invented test values have no standing as corrected source data.
+The reader and preview API verified the test digest
+\`70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985\`.
+Restoration required a matching test revision and exact test bytes. It
+appended revision 3 without editing or deleting earlier publications.
+The restricted reader can verify only the current view. No administrator
+credentials were used to enumerate history.
+
+The restored data retains the FY 2020–21 gap, possible loan chronology
+conflict and unusual FY 2023–24 amounts of 8.91 / 0.77 lakh. The affected
+growth comparisons remain unavailable. [Data quality](./DATA-QUALITY.md)
+and [the project specification](./PROJECT_SPEC.md) define the assessment
+semantics. The optional backend is confined to the feature branch.
+
+## Verification evidence
+
+- **Access controls.** Anonymous GET and POST reached Vercel's sign-in gate
+  (302). Using the authenticated CLI to pass only that gate, GET returned
+  200, a matching conditional request returned 304 with the same ETag,
+  and POST, PUT, PATCH and DELETE returned 405 with \`Allow: GET\`. The
+  database remained at revision 1 throughout the write-rejection checks.
+- **Database permissions.** Neither restricted role had direct table access.
+  Reader publication and deletion attempts and publisher view reads and
+  direct updates failed with SQLSTATE \`42501\`. The denial checks used
+  rollback and nonmatching predicates. Database privilege checks confirmed
+  that \`anon\` and \`authenticated\` lacked schema usage and function execution.
+- **Secrets and TLS.** The only project variable listed was a hidden
+  \`FILESURE_READER_URL\` secret scoped to Preview and this branch. The
+  publisher stayed in local Windows-protected storage and was passed only
+  to local publication processes. Node verifies the certificate chain and
+  hostname using the public Supabase root on shared poolers. The browser
+  asset check found no connection URI, database variable names or certificate
+  material. See [setup and CA rotation](./BACKEND-REPORT.md).
+- **Browser synchronization.** A temporary Chromium test relayed deployed
+  assets and API responses through the authenticated Vercel CLI. The first
+  live conditional poll returned revision 2 with its expected digest, but
+  the test timed out waiting to confirm the screen. The restoration guard
+  immediately restored the original. The timeout's cause was not established.
+- **Recovery.** To avoid another publication, the follow-up test replayed
+  revision 1 and 2 bytes with test response metadata and advanced the browser
+  clock for the first update. Metrics, both charts, the financial table and
+  warning count updated while the table stayed open. An injected HTTP 503
+  retained revision 2 with a sync warning. At 360 px a new load during the
+  failure showed the labelled original fallback and static source link.
+  Reconnect restored the replayed publication. The next natural conditional
+  poll fetched **live revision 3** in 63 seconds and restored the figures,
+  both charts, source link and three warnings without reloading. No runtime
+  errors or horizontal overflow were observed in that run.
+- **Local regression.** TypeScript and production build passed, Vitest passed
+  107 tests, and Playwright passed 24 including two accessibility checks.
+  The sandbox could not locate the existing browser. The suite passed after
+  stopping its leftover test server and using the installed browser.
+  The independent Python audit confirmed 19 rows, 18 unique IDs and eight
+  primary accounts. Both original file hashes matched.
+
+## Scope and limitations
+
+The preview requires authorized Vercel access. The public static site and its
+deployment settings were left unchanged. API failure was simulated in the
+test client without interrupting Supabase. The initial live 1-to-2 screen
+transition remains unconfirmed end to end. The reverse transition was
+verified against the hosted API. These checks do not cover sustained load,
+provider outages or a production database rollout.
*** End Patch`))

~~~~

## Record 1442

2026-12-29T09:00:16.642Z · FileChange

~~~~json
{"timestamp":"2026-12-29T09:00:16.642Z","ordinal":3951,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"FileChange","id":"exec-af02097c-57c1-4491-b3b1-0228e85a287d","changes":{"D:\\Projects\\FileSure Assessment\\BACKEND-REPORT.md":{"type":"update","unified_diff":"@@ -176,3 +176,4 @@\n check used a temporary local harness and a synthetic later filing. No test\n-filings were published externally.\n+filings were published externally during those local checks. The separate\n+hosted preview test and restoration are recorded in the hosted report.\n \n","move_path":null},"D:\\Projects\\FileSure Assessment\\HOSTED-VERIFICATION.md":{"type":"add","content":"# Hosted backend verification\n\nVerified on 29 December 2026 for `feature/versioned-filings`. The\n[protected preview](https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app/)\nuses a separate Supabase development database. The\n[tested deployment](https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app/)\nran application commit `7cd74a4`. Production remains the original static\nassessment on `main` at `5617d03`.\n\n**Final published state — revision 3.** The reader and the Vercel API\nreturned the same 3,164 bytes as both original files. SHA-256 was\n`ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`.\nThe hosted migration and initial seed were already complete when work resumed.\nNeither was repeated.\n\n## Publication and restoration\n\n| Revision | Source | Latest revenue / profit in INR lakh | Margin | Warnings |\n| --- | --- | --- | --- | --- |\n| 1 | Original assessment | 1,124.6 / 102.3 | 9.1% | 3 |\n| 2 | Temporary synthetic test | 1,200 / 144 | 12% | 2 |\n| 3 | Exact original bytes restored | 1,124.6 / 102.3 | 9.1% | 3 |\n\nThe local publisher used expected revisions 1 and 2 in sequence. Revision 2\nretained the 19 supplied rows and appended two clearly identified test filings\nwith later dates and explicit `Revised` notes. The FY 2023–24 test account\nused 720 / 68 lakh, which removed the magnitude warning for that snapshot.\nThese invented test values have no standing as corrected source data.\nThe reader and preview API verified the test digest\n`70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985`.\nRestoration required a matching test revision and exact test bytes. It\nappended revision 3 without editing or deleting earlier publications.\nThe restricted reader can verify only the current view. No administrator\ncredentials were used to enumerate history.\n\nThe restored data retains the FY 2020–21 gap, possible loan chronology\nconflict and unusual FY 2023–24 amounts of 8.91 / 0.77 lakh. The affected\ngrowth comparisons remain unavailable. [Data quality](./DATA-QUALITY.md)\nand [the project specification](./PROJECT_SPEC.md) define the assessment\nsemantics. The optional backend is confined to the feature branch.\n\n## Verification evidence\n\n- **Access controls.** Anonymous GET and POST reached Vercel's sign-in gate\n  (302). Using the authenticated CLI to pass only that gate, GET returned\n  200, a matching conditional request returned 304 with the same ETag,\n  and POST, PUT, PATCH and DELETE returned 405 with `Allow: GET`. The\n  database remained at revision 1 throughout the write-rejection checks.\n- **Database permissions.** Neither restricted role had direct table access.\n  Reader publication and deletion attempts and publisher view reads and\n  direct updates failed with SQLSTATE `42501`. The denial checks used\n  rollback and nonmatching predicates. Database privilege checks confirmed\n  that `anon` and `authenticated` lacked schema usage and function execution.\n- **Secrets and TLS.** The only project variable listed was a hidden\n  `FILESURE_READER_URL` secret scoped to Preview and this branch. The\n  publisher stayed in local Windows-protected storage and was passed only\n  to local publication processes. Node verifies the certificate chain and\n  hostname using the public Supabase root on shared poolers. The browser\n  asset check found no connection URI, database variable names or certificate\n  material. See [setup and CA rotation](./BACKEND-REPORT.md).\n- **Browser synchronization.** A temporary Chromium test relayed deployed\n  assets and API responses through the authenticated Vercel CLI. The first\n  live conditional poll returned revision 2 with its expected digest, but\n  the test timed out waiting to confirm the screen. The restoration guard\n  immediately restored the original. The timeout's cause was not established.\n- **Recovery.** To avoid another publication, the follow-up test replayed\n  revision 1 and 2 bytes with test response metadata and advanced the browser\n  clock for the first update. Metrics, both charts, the financial table and\n  warning count updated while the table stayed open. An injected HTTP 503\n  retained revision 2 with a sync warning. At 360 px a new load during the\n  failure showed the labelled original fallback and static source link.\n  Reconnect restored the replayed publication. The next natural conditional\n  poll fetched **live revision 3** in 63 seconds and restored the figures,\n  both charts, source link and three warnings without reloading. No runtime\n  errors or horizontal overflow were observed in that run.\n- **Local regression.** TypeScript and production build passed, Vitest passed\n  107 tests, and Playwright passed 24 including two accessibility checks.\n  The sandbox could not locate the existing browser. The suite passed after\n  stopping its leftover test server and using the installed browser.\n  The independent Python audit confirmed 19 rows, 18 unique IDs and eight\n  primary accounts. Both original file hashes matched.\n\n## Scope and limitations\n\nThe preview requires authorized Vercel access. The public static site and its\ndeployment settings were left unchanged. API failure was simulated in the\ntest client without interrupting Supabase. The initial live 1-to-2 screen\ntransition remains unconfirmed end to end. The reverse transition was\nverified against the hosted API. These checks do not cover sustained load,\nprovider outages or a production database rollout.\n"}},"status":"completed","stdout":"Success. Updated the following files:\nA HOSTED-VERIFICATION.md\nM BACKEND-REPORT.md\n","stderr":""},"started_at_ms":1798534816077,"completed_at_ms":1798534816642}}
~~~~

## Record 1443

2026-12-29T09:00:16.672Z · Output

`exec` · `call_1db3095e9fb4426189705d20ef6653b9`

~~~~
Script completed
Wall time 0.6 seconds
Output:

~~~~

~~~~
{}
~~~~

## Record 1444

2026-12-29T09:00:29.018Z · Call

`exec` · `call_b1f996ac028c4f89b54303018dd03089`

~~~~
let latest=load('harness').split("  await state(1)")[0].replace("const preview='"+load("pv")+"'","const preview=process.argv[2];assert(/^https:\\/\\/filesure-company-story-[a-z0-9]+-mak-8175\\.vercel\\.app$/.test(preview))").replace("await page.goto(preview", "outages=true;await page.setViewportSize({width:360,height:800});await page.goto(preview").replace("assert.equal(raw.headers['x-filings-revision'],'1')","assert.equal(raw.headers['x-filings-revision'],'3')")
latest+=`  await state(0)
  const before=nav
  const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))
  outages=false
  await resume()
  await state(3)
  assert.equal(nav,before)
  console.log('PASS static fallback to live revision 3')
  outages=true
  await resume()
  await expect(status).toContainText('Sync unavailable')
  await expect(status).toContainText('Revision 3')
  outages=false
  await resume()
  await expect(status).toContainText('Up to date',{timeout:15000})
  await state(3)
  assert.equal(nav,before)
  assert.equal(errors,0)
  console.log('PASS failed refresh then live conditional recovery without reload')
`+ load('harness').slice(load('harness').lastIndexOf('} catch(e)'))
text(await tools.apply_patch(`*** Begin Patch\n*** Add File: .visual-check/final-preview.mjs\n${latest.split('\n').map(x=>'+'+x).join('\n')}\n*** End Patch`))
await eval(load('r'))(`git status -sb; git diff --check; git grep -n 'only been tested locally\\|hosted.*pending' -- README.md BACKEND-REPORT.md; node --check .visual-check/final-preview.mjs; Get-FileHash filings.json,public/data/filings.json`)

~~~~

## Record 1445

2026-12-29T09:00:29.335Z · FileChange

~~~~json
{"timestamp":"2026-12-29T09:00:29.335Z","ordinal":3958,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"FileChange","id":"exec-fb80d295-ac4c-44ef-a313-53d3f8312b29","changes":{"D:\\Projects\\FileSure Assessment\\.visual-check\\final-preview.mjs":{"type":"add","content":"import { chromium, expect } from '@playwright/test'\nimport { execFile } from 'node:child_process'\nimport { promisify } from 'node:util'\nimport { createHash } from 'node:crypto'\nimport { readFileSync } from 'node:fs'\nimport { join } from 'node:path'\nimport assert from 'node:assert/strict'\nimport { createInterface } from 'node:readline'\nconst vc = join(process.env.LOCALAPPDATA, 'FileSurePreview','vercel.exe')\nconst preview=process.argv[2];assert(/^https:\\/\\/filesure-company-story-[a-z0-9]+-mak-8175\\.vercel\\.app$/.test(preview))\nconst run = promisify(execFile)\nconst digest=body=>createHash('sha256').update(body).digest('hex')\nconst baseline = readFileSync('filings.json')\nconst sample = readFileSync('.visual-check/hosted-sample.json')\nlet stage='boot', nav=0, outages=false,errors=0\nconst cache=new Map()\nconst lines=createInterface({input:process.stdin})[Symbol.asyncIterator]()\nasync function signal(name){\n  stage=name\n  console.log(name)\n  const reply=await lines.next()\n  assert.equal(reply.value,'ok')\n}\nasync function read(path,tag) {\n  assert(/^\\/(?:assets\\/[\\w.-]+|data\\/filings.json|api\\/filings)?$/.test(path))\n  if(cache.has(path))return cache.get(path)\n  const args=['curl',path,'--deployment',preview,'--','-sS','-i','--max-time','15']\n  if(tag) {\n    assert(/^W\\/\"\\d+-[0-9a-f]{64}\"$/.test(tag))\n    args.push('-H','If-None-Match: '+tag)\n  }\n  const {stdout}=await run(vc,args,{encoding:'buffer',maxBuffer:2000000,timeout:25000, windowsHide:true})\n  const split=stdout.indexOf('\\r\\n\\r\\n')\n  assert(split>0)\n  const head=stdout.subarray(0,split).toString('latin1').split('\\r\\n')\n  const status=Number(head.shift().split(' ')[1])\n  const body=stdout.subarray(split+4)\n  const headers={}\n  for(const line of head) {\n    const name=line.split(':')[0].toLowerCase()\n    if(['content-type','cache-control','etag','x-filings-revision','x-filings-sha256','x-filings-published-at'].includes(name))\n      headers[name]=line.slice(name.length+1).trim()\n  }\n  if(path==='/api/filings'){\n    console.log('API',status,Number(headers['x-filings-revision']||0),'conditional',!!tag,'matchingETag',!!tag&&tag===headers.etag)\n    if(status===304)assert(tag&&tag===headers.etag)\n    else {\n      assert.equal(status,200)\n      assert.equal(digest(body),headers['x-filings-sha256'])\n      assert(body.equals(headers['x-filings-revision']==='2'?sample:baseline))\n    }\n  } else {\n    assert.equal(status,200)\n    if(path==='/data/filings.json')assert(body.equals(baseline))\n    assert(!/FILESURE_(PUBLISHER|READER)_URL|postgresql:\\/\\/|BEGIN (?:CERTIFICATE|PRIVATE KEY)/.test(body.toString()))\n    cache.set(path,{status,headers,body})\n  }\n  return {status,headers,body}\n}\nlet browser\ntry {\n  stage='origin'\n  const html=(await read('/')).body.toString()\n  const paths=Array.from(new Set(html.match(/\\/assets\\/[\\w.-]+/g)))\n  console.log('asset count',paths.length)\n  assert(paths.length>=3)\n  await Promise.all([...paths,'/data/filings.json'].map(p=>read(p)))\n  const raw=await read('/api/filings')\n  assert.equal(raw.headers['x-filings-revision'],'3')\n  stage='conditional'\n  assert.equal((await read('/api/filings',raw.headers.etag)).status,304)\n  browser=await chromium.launch()\n  const page=await browser.newPage({viewport:{width:1440,height:930},reducedMotion:'reduce'})\n  page.on('pageerror',()=>errors++)\n  page.on('framenavigated',f=>{if(f===page.mainFrame())nav++})\n  await page.route('**/*',async route=>{\n    try {\n      const u=new URL(route.request().url())\n      if(u.origin!==preview||u.pathname==='/favicon.ico') return await route.abort()\n      if(u.pathname==='/api/filings'&&outages) return await route.fulfill({status:503,body:'{}'})\n      const res=await read(u.pathname,route.request().headers()['if-none-match'])\n      await route.fulfill(res)\n    } catch {console.log('route failure',stage);await route.abort().catch(()=>{})}\n  })\n  const status=page.locator('.sync-status')\n  async function state(rev,timeout=14000){\n    stage='revision-'+rev\n    const synthetic=rev===2\n    await expect(status).toContainText(rev?'Revision '+rev:'Static fallback',{timeout})\n    if(rev)await expect(status).toContainText('Up to date')\n    stage='metrics-'+rev\n    await expect(page.locator('.metric-value')).toHaveText(synthetic?['INR 1,200 lakh','INR 144 lakh','12%']:['INR 1,124.6 lakh','INR 102.3 lakh','9.1%'])\n    await expect(page.locator('.quality-brief-count')).toContainText((synthetic?2:3)+' unresolved')\n    await expect(page.locator('#quality-DQ-07')).toHaveCount(synthetic?0:1)\n    for(const code of ['04','06'])await expect(page.locator('#quality-DQ-'+code)).toHaveCount(1)\n    stage='charts-'+rev\n    await expect(page.locator('.recharts-surface')).toHaveCount(2)\n    await expect(page.getByText('No accounts',{exact:true})).toHaveCount(2)\n    await expect(page.locator('.chart-area').getByText('Review',{exact:true})).toHaveCount(synthetic?0:2)\n    const bars=[]\n    for(const series of ['revenue','profit']){\n      const chart=page.locator('.'+series+'-chart')\n      await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(8)\n      bars.push((await chart.locator('.recharts-bar-rectangle').nth(6).boundingBox()).height)\n    }\n    assert(bars.every(x=>synthetic?x>20:x<3))\n    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))\n    console.log('PASS revision',rev,'metrics warnings missing year chart heights',...bars.map(x=>x.toFixed(2)))\n  }\n  stage='load'\n  outages=true;await page.setViewportSize({width:360,height:800});await page.goto(preview,{timeout:50000})\n  await state(0)\n  const before=nav\n  const resume=()=>page.evaluate(()=>window.dispatchEvent(new Event('online')))\n  outages=false\n  await resume()\n  await state(3)\n  assert.equal(nav,before)\n  console.log('PASS static fallback to live revision 3')\n  outages=true\n  await resume()\n  await expect(status).toContainText('Sync unavailable')\n  await expect(status).toContainText('Revision 3')\n  outages=false\n  await resume()\n  await expect(status).toContainText('Up to date',{timeout:15000})\n  await state(3)\n  assert.equal(nav,before)\n  assert.equal(errors,0)\n  console.log('PASS failed refresh then live conditional recovery without reload')\n} catch(e) {\n  console.log('FAILED stage',stage,'line',String(e.stack).match(/hosted-check.mjs:(\\d+)/)?.[1]||0)\n  process.exitCode=1\n} finally {\n  if(browser)await browser.close()\n  process.stdin.destroy()\n}\n"}},"status":"completed","stdout":"Success. Updated the following files:\nA .visual-check/final-preview.mjs\n","stderr":""},"started_at_ms":1798534829064,"completed_at_ms":1798534829335}}
~~~~

## Record 1446

2026-12-29T09:00:30.380Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T09:00:30.380Z","ordinal":3959,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-bcc0fce5-e192-4434-be88-71d90616e596","process_id":"61790","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","git status -sb; git diff --check; git grep -n 'only been tested locally\\|hosted.*pending' -- README.md BACKEND-REPORT.md; node --check .visual-check/final-preview.mjs; Get-FileHash filings.json,public/data/filings.json"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"git status -sb; git diff --check; git grep -n 'only been tested locally\\|hosted.*pending' -- README.md BACKEND-REPORT.md; node --check .visual-check/final-preview.mjs; Get-FileHash filings.json,public/data/filings.json"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"## feature/versioned-filings...origin/feature/versioned-filings\n M BACKEND-REPORT.md\n M README.md\n?? HOSTED-VERIFICATION.md\nwarning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\n\r\nAlgorithm       Hash                                                                   Path\r\n---------       ----                                                                   ----\r\nSHA256          BA2E47F2F4185975D3F34483F1397BAF8E0A6DB06C57D84D1BADDD862DADFF1C       D:\\Projects\\FileSure Assessment…\r\nSHA256          BA2E47F2F4185975D3F34483F1397BAF8E0A6DB06C57D84D1BADDD862DADFF1C       D:\\Projects\\FileSure Assessment…\r\n\r\n","exit_code":0,"duration":{"secs":0,"nanos":847188000}},"started_at_ms":1798534829367,"completed_at_ms":1798534830380}}
~~~~

## Record 1447

2026-12-29T09:00:30.395Z · Output

`exec` · `call_b1f996ac028c4f89b54303018dd03089`

~~~~
Script completed
Wall time 1.3 seconds
Output:

~~~~

~~~~
{}
~~~~

~~~~
## feature/versioned-filings...origin/feature/versioned-filings
 M BACKEND-REPORT.md
 M README.md
?? HOSTED-VERIFICATION.md
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it

Algorithm       Hash                                                                   Path
---------       ----                                                                   ----
SHA256          BA2E47F2F4185975D3F34483F1397BAF8E0A6DB06C57D84D1BADDD862DADFF1C       D:\Projects\FileSure Assessment…
SHA256          BA2E47F2F4185975D3F34483F1397BAF8E0A6DB06C57D84D1BADDD862DADFF1C       D:\Projects\FileSure Assessment…


~~~~

## Record 1448

2026-12-29T09:00:47.152Z · Call

`exec` · `call_bbefcf497d1b450994cfb344f40417ce`

~~~~
// @exec: {"yield_time_ms": 1}
store("finalCmd",String.raw`$vc="$env:LOCALAPPDATA\FileSurePreview\vercel.exe"
if ((git branch --show-current) -ne 'feature/versioned-filings' -or (git rev-parse --short HEAD) -ne '7cd74a4') {exit 1}
git add -- README.md BACKEND-REPORT.md HOSTED-VERIFICATION.md
git diff --cached --check
if ($LASTEXITCODE -ne 0) {exit 1}
git commit -m "Document verified Supabase preview, access checks and baseline restoration" -- README.md BACKEND-REPORT.md HOSTED-VERIFICATION.md
if ($LASTEXITCODE -ne 0) {exit 1}
git push origin HEAD:refs/heads/feature/versioned-filings
if ($LASTEXITCODE -ne 0) {exit 1}
git status -sb
git ls-remote --heads origin refs/heads/main refs/heads/feature/versioned-filings
& $vc env ls --project filesure-company-story
& $vc ls filesure-company-story --environment production --limit 1
for ($i=0; $i -lt 10; $i++){
    $target=(& $vc ls filesure-company-story --environment preview --limit 1 2>$null | Where-Object {$_ -match '^https://filesure-company-story-[a-z0-9]+-mak-8175\.vercel\.app$'} | Select-Object -First 1)
    if($target -and $target -notmatch '4jws1m4mw'){ break }
    Start-Sleep -Seconds 4
}
if (!$target){exit 1}
Write-Output $target
& $vc inspect $target --wait 2>&1 | Select-String 'Ready|Error|git-feature|target|api/filings'
node .visual-check/final-preview.mjs $target`)
await eval(load('r'))(load('finalCmd'),'Allow pushing the report only to feature/versioned-filings and checking the resulting preview, live recovery, secret scope and unchanged production deployment without any further database writes?',{yield_time_ms:1000})

~~~~

## Record 1449

2026-12-29T09:03:27.977Z · Output

`exec` · `call_bbefcf497d1b450994cfb344f40417ce`

~~~~
Script running with cell ID 41
Wall time 0.0 seconds
Output:

~~~~

## Record 1450

2026-12-29T09:03:40.185Z · Call

`wait` · `call_1c895bb2c0a14e4bb1e1ec011424957a`

~~~~
{"cell_id":"41","yield_time_ms":1000}
~~~~

## Record 1451

2026-12-29T09:03:40.224Z · Output

`wait` · `call_1c895bb2c0a14e4bb1e1ec011424957a`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'HOSTED-VERIFICATION.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'HOSTED-VERIFICATION.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
[feature/versioned-filings 414abc0] Document verified Supabase preview, access checks and baseline restoration
 3 files changed, 113 insertions(+), 14 deletions(-)
 create mode 100644 HOSTED-VERIFICATION.md
To https://github.com/Mak1565/filesure-company-story.git
   7cd74a4..414abc0  HEAD -> feature/versioned-filings
## feature/versioned-filings...origin/feature/versioned-filings
414abc04cd95d5b83360b02e7a0e5a964eb15f2a	refs/heads/feature/versioned-filings
5617d03efaa25db9631b9d279912613a3b9f3f85	refs/heads/main
> Environment Variables found for mak-8175/filesure-company-story [424ms]

 name                       value     type      environments (git branch)                   created    
 FILESURE_READER_URL        Hidden    Secret    Preview (feature/versioned-filings)         13h ago    

Next steps:
- Add an Environment Variable:
  vercel env add --project filesure-company-story
- Remove an Environment Variable:
  vercel env remove --project filesure-company-story
- Pull Development Environment Variables into .env.local:
  vercel env pull --project filesure-company-story
> Production deployments for mak-8175/filesure-company-story [2s]

  Age     Project                             Deployment                                                       Status      Environment              Duration     Username     
  20h     mak-8175/filesure-company-story     https://filesure-company-story-klny4frq2-mak-8175.vercel.app     ● Ready     Production (Current)     12s          mak1565      

https://filesure-company-story-klny4frq2-mak-8175.vercel.app
  Next page:
    vercel ls filesure-company-story --environment production --limit 1 --next 1798464019588
https://filesure-company-story-4g12c8avb-mak-8175.vercel.app

~~~~

~~~~
79230
~~~~

## Record 1452

2026-12-29T09:03:48.196Z · Call

`exec` · `call_523bc86a369f48f1bd6cfb0cc098e93d`

~~~~
await eval(load('poll'))(79230,15000)

~~~~

## Record 1453

2026-12-29T09:04:03.229Z · Output

`exec` · `call_523bc86a369f48f1bd6cfb0cc098e93d`

~~~~
Script completed
Wall time 15.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"92baeb","wall_time_seconds":15.0074939,"session_id":79230,"original_token_count":90,"output":"\r\n    target\tpreview\r\n    status\t● Ready\r\n    ╶ https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app\r\n    └── λ api/filings (613.8KB) [iad1]\r\nasset count 4\nAPI 200 3 conditional false matchingETag false\nAPI 304 0 conditional true matchingETag true\nPASS revision 0 metrics warnings missing year chart heights 1.10 0.52\n"}
~~~~

## Record 1454

2026-12-29T09:04:06.973Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T09:04:06.973Z","ordinal":3986,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c0e5-b4ad-7f61-afed-1f0d0a7eb4d4","item":{"type":"CommandExecution","id":"exec-186e0e21-a98b-47cb-b420-c68d7b674214","process_id":"79230","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","$vc=\"$env:LOCALAPPDATA\\FileSurePreview\\vercel.exe\"\nif ((git branch --show-current) -ne 'feature/versioned-filings' -or (git rev-parse --short HEAD) -ne '7cd74a4') {exit 1}\ngit add -- README.md BACKEND-REPORT.md HOSTED-VERIFICATION.md\ngit diff --cached --check\nif ($LASTEXITCODE -ne 0) {exit 1}\ngit commit -m \"Document verified Supabase preview, access checks and baseline restoration\" -- README.md BACKEND-REPORT.md HOSTED-VERIFICATION.md\nif ($LASTEXITCODE -ne 0) {exit 1}\ngit push origin HEAD:refs/heads/feature/versioned-filings\nif ($LASTEXITCODE -ne 0) {exit 1}\ngit status -sb\ngit ls-remote --heads origin refs/heads/main refs/heads/feature/versioned-filings\n& $vc env ls --project filesure-company-story\n& $vc ls filesure-company-story --environment production --limit 1\nfor ($i=0; $i -lt 10; $i++){\n    $target=(& $vc ls filesure-company-story --environment preview --limit 1 2>$null | Where-Object {$_ -match '^https://filesure-company-story-[a-z0-9]+-mak-8175\\.vercel\\.app$'} | Select-Object -First 1)\n    if($target -and $target -notmatch '4jws1m4mw'){ break }\n    Start-Sleep -Seconds 4\n}\nif (!$target){exit 1}\nWrite-Output $target\n& $vc inspect $target --wait 2>&1 | Select-String 'Ready|Error|git-feature|target|api/filings'\nnode .visual-check/final-preview.mjs $target"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"$vc=\"$env:LOCALAPPDATA\\FileSurePreview\\vercel.exe\"\nif ((git branch --show-current) -ne 'feature/versioned-filings' -or (git rev-parse --short HEAD) -ne '7cd74a4') {exit 1}\ngit add -- README.md BACKEND-REPORT.md HOSTED-VERIFICATION.md\ngit diff --cached --check\nif ($LASTEXITCODE -ne 0) {exit 1}\ngit commit -m \"Document verified Supabase preview, access checks and baseline restoration\" -- README.md BACKEND-REPORT.md HOSTED-VERIFICATION.md\nif ($LASTEXITCODE -ne 0) {exit 1}\ngit push origin HEAD:refs/heads/feature/versioned-filings\nif ($LASTEXITCODE -ne 0) {exit 1}\ngit status -sb\ngit ls-remote --heads origin refs/heads/main refs/heads/feature/versioned-filings\n& $vc env ls --project filesure-company-story\n& $vc ls filesure-company-story --environment production --limit 1\nfor ($i=0; $i -lt 10; $i++){\n    $target=(& $vc ls filesure-company-story --environment preview --limit 1 2>$null | Where-Object {$_ -match '^https://filesure-company-story-[a-z0-9]+-mak-8175\\.vercel\\.app$'} | Select-Object -First 1)\n    if($target -and $target -notmatch '4jws1m4mw'){ break }\n    Start-Sleep -Seconds 4\n}\nif (!$target){exit 1}\nWrite-Output $target\n& $vc inspect $target --wait 2>&1 | Select-String 'Ready|Error|git-feature|target|api/filings'\nnode .visual-check/final-preview.mjs $target"}],"source":"unified_exec_startup","status":"completed","aggregated_output":"warning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'HOSTED-VERIFICATION.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'BACKEND-REPORT.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'HOSTED-VERIFICATION.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\n[feature/versioned-filings 414abc0] Document verified Supabase preview, access checks and baseline restoration\n 3 files changed, 113 insertions(+), 14 deletions(-)\n create mode 100644 HOSTED-VERIFICATION.md\nTo https://github.com/Mak1565/filesure-company-story.git\n   7cd74a4..414abc0  HEAD -> feature/versioned-filings\n## feature/versioned-filings...origin/feature/versioned-filings\n414abc04cd95d5b83360b02e7a0e5a964eb15f2a\trefs/heads/feature/versioned-filings\n5617d03efaa25db9631b9d279912613a3b9f3f85\trefs/heads/main\n> Environment Variables found for mak-8175/filesure-company-story [424ms]\n\n name                       value     type      environments (git branch)                   created    \n FILESURE_READER_URL        Hidden    Secret    Preview (feature/versioned-filings)         13h ago    \n\nNext steps:\n- Add an Environment Variable:\n  vercel env add --project filesure-company-story\n- Remove an Environment Variable:\n  vercel env remove --project filesure-company-story\n- Pull Development Environment Variables into .env.local:\n  vercel env pull --project filesure-company-story\n> Production deployments for mak-8175/filesure-company-story [2s]\n\n  Age     Project                             Deployment                                                       Status      Environment              Duration     Username     \n  20h     mak-8175/filesure-company-story     https://filesure-company-story-klny4frq2-mak-8175.vercel.app     ● Ready     Production (Current)     12s          mak1565      \n\nhttps://filesure-company-story-klny4frq2-mak-8175.vercel.app\n  Next page:\n    vercel ls filesure-company-story --environment production --limit 1 --next 1798464019588\nhttps://filesure-company-story-4g12c8avb-mak-8175.vercel.app\r\n\r\n    target\tpreview\r\n    status\t● Ready\r\n    ╶ https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app\r\n    └── λ api/filings (613.8KB) [iad1]\r\nasset count 4\nAPI 200 3 conditional false matchingETag false\nAPI 304 0 conditional true matchingETag true\nPASS revision 0 metrics warnings missing year chart heights 1.10 0.52\nAPI 200 3 conditional false matchingETag false\nPASS revision 3 metrics warnings missing year chart heights 1.10 0.52\nPASS static fallback to live revision 3\nAPI 304 0 conditional true matchingETag true\nPASS revision 3 metrics warnings missing year chart heights 1.10 0.52\nPASS failed refresh then live conditional recovery without reload\n\r\n","exit_code":0,"duration":{"secs":38,"nanos":842911300}},"started_at_ms":1798534847190,"completed_at_ms":1798535046973}}
~~~~

## Record 1455

2026-12-29T09:04:10.298Z · Call

`exec` · `call_35ad3b3aacad4ea19982220a70f60f34`

~~~~
await eval(load('poll'))(79230,15000)

~~~~

## Record 1456

2026-12-29T09:04:10.360Z · Output

`exec` · `call_35ad3b3aacad4ea19982220a70f60f34`

~~~~
Script completed
Wall time 0.0 seconds
Output:

~~~~

~~~~
{"chunk_id":"c637b2","wall_time_seconds":0.0000115,"exit_code":0,"original_token_count":85,"output":"API 200 3 conditional false matchingETag false\nPASS revision 3 metrics warnings missing year chart heights 1.10 0.52\nPASS static fallback to live revision 3\nAPI 304 0 conditional true matchingETag true\nPASS revision 3 metrics warnings missing year chart heights 1.10 0.52\nPASS failed refresh then live conditional recovery without reload\n\r\n"}
~~~~

## Record 1457

2026-12-29T09:10:59.353Z · Call

`exec` · `call_ae8ae9478ef447ac9dd4a41c76445988`

~~~~
text(typeof load('r'));text((await tools.exec_command({cmd:`git status -sb; git log -2 --oneline; Get-Content src/lib/financials.ts,src/data/types.ts,vite.config.ts,src/features/company-story/Header.tsx; Get-Content src/style.css | Select-Object -First 75; Get-Content src/data/schema.ts; Get-ChildItem -Name AGENTS.md -ErrorAction SilentlyContinue` })).output)

~~~~

## Record 1458

2026-12-29T09:11:00.158Z · CommandExecution

~~~~json
{"timestamp":"2026-12-29T09:11:00.158Z","ordinal":4018,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a2bb77-7dbc-74b2-aa7d-5186743b34dd","turn_id":"01a2c110-fdb7-76b1-8327-445e67b176e7","item":{"type":"CommandExecution","id":"exec-d5d7f649-1a6a-4620-8ede-5bb5a4f959ed","process_id":"49948","command":["C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\\dependencies\\native\\powershell\\pwsh.exe","-Command","git status -sb; git log -2 --oneline; Get-Content src/lib/financials.ts,src/data/types.ts,vite.config.ts,src/features/company-story/Header.tsx; Get-Content src/style.css | Select-Object -First 75; Get-Content src/data/schema.ts; Get-ChildItem -Name AGENTS.md -ErrorAction SilentlyContinue"],"cwd":"file:///D:/Projects/FileSure%20Assessment","parsed_cmd":[{"type":"unknown","cmd":"git status -sb; git log -2 --oneline; Get-Content src/lib/financials.ts,src/data/types.ts,vite.config.ts,src/features/company-story/Header.tsx; Get-Content src/style.css | Select-Object -First 75; Get-Content src/data/schema.ts; Get-ChildItem -Name AGENTS.md -ErrorAction SilentlyContinue"}],"source":"unified_exec_startup","status":"failed","aggregated_output":"## feature/versioned-filings...origin/feature/versioned-filings\n414abc0 Document verified Supabase preview, access checks and baseline restoration\n7cd74a4 Verify shared Supabase poolers with their published root CA\nimport { financialYearStart, inrToLakh, toPaise } from '../data/schema'\r\nimport type { Period } from '../data/types'\r\nimport { formatLakh, formatPercent } from './format'\r\n\r\nexport type Metric = { value: number; reason: null } | { value: null; reason: string }\r\nconst unavailable = (reason: string): Metric => ({ value: null, reason })\r\nconst measured = (value: number): Metric => Number.isFinite(value)\r\n  ? { value, reason: null }\r\n  : unavailable('The calculation exceeds the supported numeric range.')\r\n\r\nexport function reportedAmounts(period: Period): { revenue: number | null; profit: number | null } {\r\n  const amounts = period.record?.amountsInr\r\n  return amounts\r\n    ? { revenue: inrToLakh(amounts.revenue), profit: inrToLakh(amounts.profit) }\r\n    : { revenue: null, profit: null }\r\n}\r\n\r\nexport function reportedMargin(period: Period): Metric {\r\n  const { revenue, profit } = reportedAmounts(period)\r\n  if (revenue === null || profit === null) return unavailable('Reported amounts are unavailable.')\r\n  if (revenue <= 0) return unavailable('Margin requires positive revenue.')\r\n  return measured(profit / revenue * 100)\r\n}\r\n\r\nfunction comparisonReason(current: Period, previous: Period | undefined): string | null {\r\n  if (!current.record || !previous?.record) return 'A consecutive reporting period is unavailable.'\r\n  const currentYear = financialYearStart(current.year)\r\n  const previousYear = financialYearStart(previous.year)\r\n  if (currentYear === null || previousYear === null || currentYear !== previousYear + 1) {\r\n    return 'Comparisons require consecutive financial years.'\r\n  }\r\n  if (current.suspect || previous.suspect) return 'Comparison withheld because a reported magnitude needs review.'\r\n  return null\r\n}\r\n\r\nexport function revenueYoY(current: Period, previous?: Period): Metric {\r\n  const reason = comparisonReason(current, previous)\r\n  if (reason) return unavailable(reason)\r\n  const now = reportedAmounts(current).revenue\r\n  const before = previous ? reportedAmounts(previous).revenue : null\r\n  if (now === null || before === null) return unavailable('Revenue is unavailable.')\r\n  if (before <= 0) return unavailable('Revenue growth requires a positive prior-year base.')\r\n  return measured((now - before) / before * 100)\r\n}\r\n\r\nexport type ProfitTransition = 'loss-to-profit' | 'profit-to-loss' | 'loss-to-break-even' |\r\n  'profit-to-break-even' | 'break-even-to-profit' | 'break-even-to-loss' | 'same-sign'\r\n\r\nexport function profitTransition(before: number, now: number): ProfitTransition {\r\n  if (before < 0 && now > 0) return 'loss-to-profit'\r\n  if (before > 0 && now < 0) return 'profit-to-loss'\r\n  if (before < 0 && now === 0) return 'loss-to-break-even'\r\n  if (before > 0 && now === 0) return 'profit-to-break-even'\r\n  if (before === 0 && now > 0) return 'break-even-to-profit'\r\n  if (before === 0 && now < 0) return 'break-even-to-loss'\r\n  return 'same-sign'\r\n}\r\n\r\nexport function profitChange(current: Period, previous?: Period): { change: Metric; transition: ProfitTransition | null } {\r\n  const reason = comparisonReason(current, previous)\r\n  if (reason) return { change: unavailable(reason), transition: null }\r\n  const now = reportedAmounts(current).profit\r\n  const before = previous ? reportedAmounts(previous).profit : null\r\n  if (now === null || before === null) return { change: unavailable('Reported profit is unavailable.'), transition: null }\r\n  const currentPaise = toPaise(current.record!.amountsInr!.profit, 'rupees')\r\n  const previousPaise = toPaise(previous!.record!.amountsInr!.profit, 'rupees')\r\n  if (currentPaise === null || previousPaise === null) return { change: unavailable('Profit precision is unsupported.'), transition: null }\r\n  const change = measured(Number(currentPaise - previousPaise) / 10_000_000)\r\n  return { change, transition: change.value === null ? null : profitTransition(before, now) }\r\n}\r\n\r\n/** The final FY is authoritative even when its account is ambiguous. */\r\nexport function latestSnapshot(periods: Period[]) {\r\n  const latest = periods.reduce<Period | null>((best, p) => {\r\n    const year = financialYearStart(p.year)\r\n    const bestYear = best ? financialYearStart(best.year) : null\r\n    return year !== null && (bestYear === null || year > bestYear) ? p : best\r\n  }, null)\r\n  if (!latest) return null\r\n  return { period: latest, ...reportedAmounts(latest), margin: reportedMargin(latest) }\r\n}\r\n\r\nfunction orderedPeriods(periods: Period[]): Period[] {\r\n  return [...periods].sort((a, b) =>\r\n    (financialYearStart(a.year) ?? 0) - (financialYearStart(b.year) ?? 0))\r\n}\r\n\r\nfunction yearText(year: string): string {\r\n  return 'FY ' + year.replace('-', '–')\r\n}\r\n\r\nfunction reliable(period: Period): boolean {\r\n  return period.state === 'available' && period.record !== null && !period.suspect\r\n}\r\n\r\nfunction highestRevenueAndProfit(period: Period, ordered: Period[]): boolean {\r\n  if (!reliable(period)) return false\r\n  const current = reportedAmounts(period)\r\n  const peers = ordered.filter(p => reliable(p) && p.year !== period.year)\r\n  return current.revenue !== null && current.profit !== null && peers.length > 0 &&\r\n    peers.every(p => {\r\n      const amounts = reportedAmounts(p)\r\n      return amounts.revenue !== null && amounts.profit !== null &&\r\n        current.revenue! >= amounts.revenue && current.profit! >= amounts.profit\r\n    })\r\n}\r\n\r\nfunction profitDescription(now: number, before?: number): string {\r\n  if (before === undefined) {\r\n    return now < 0 ? 'A loss of ' + formatLakh(-now) + ' was reported.'\r\n      : now > 0 ? 'A profit of ' + formatLakh(now) + ' was reported.' : 'Reported profit was zero.'\r\n  }\r\n  if (before < 0 && now > 0) return 'A loss of ' + formatLakh(-before) + ' became a profit of ' + formatLakh(now) + '.'\r\n  if (before > 0 && now < 0) return 'Profit of ' + formatLakh(before) + ' became a loss of ' + formatLakh(-now) + '.'\r\n  if (before < 0 && now < 0) {\r\n    if (now === before) return 'The reported loss remained ' + formatLakh(-now) + '.'\r\n    return 'The reported loss ' + (now > before ? 'narrowed' : 'widened') + ' from ' + formatLakh(-before) + ' to ' + formatLakh(-now) + '.'\r\n  }\r\n  if (before > 0 && now > 0) {\r\n    if (now === before) return 'Reported profit remained ' + formatLakh(now) + '.'\r\n    return 'Reported profit ' + (now > before ? 'rose' : 'fell') + ' from ' + formatLakh(before) + ' to ' + formatLakh(now) + '.'\r\n  }\r\n  return 'Reported profit moved from ' + formatLakh(before) + ' to ' + formatLakh(now) + '.'\r\n}\r\n\r\nexport function financialStory(periods: Period[]) {\r\n  const ordered = orderedPeriods(periods)\r\n  return ordered.map((period, index) => {\r\n    const previous = ordered[index - 1]\r\n    const yoy = revenueYoY(period, previous)\r\n    const profit = profitChange(period, previous)\r\n    const amounts = reportedAmounts(period)\r\n    let milestone: string\r\n    let insight: string\r\n    const latest = index === ordered.length - 1\r\n    const previousAmounts = previous && !previous.suspect ? reportedAmounts(previous) : null\r\n    if (period.state === 'missing') {\r\n      milestone = 'Reporting gap'\r\n      insight = 'No Accounts filing is available. Growth across this gap is unavailable.'\r\n    } else if (period.state === 'ambiguous' || period.state === 'invalid') {\r\n      milestone = 'Accounts need verification'\r\n      insight = 'The available filings do not establish a reliable account for this year.'\r\n    } else if (period.suspect) {\r\n      milestone = 'Figures requiring review'\r\n      insight = 'The figures need review and are shown as reported. Comparisons with adjacent years are withheld.'\r\n    } else if (amounts.profit === null || amounts.revenue === null) {\r\n      milestone = 'Accounts unavailable'\r\n      insight = 'Reported amounts are unavailable.'\r\n    } else {\r\n      const highest = latest && highestRevenueAndProfit(period, ordered)\r\n      milestone = highest ? amounts.profit < 0 ? 'Highest revenue with a reported loss'\r\n        : amounts.profit === 0 ? 'Highest revenue at break-even' : 'Highest reported revenue and profit'\r\n        : profit.transition === 'loss-to-profit' ? 'Return to profitability'\r\n        : profit.transition === 'profit-to-loss' ? 'Financial setback'\r\n        : index === 0 && amounts.profit < 0 ? 'Initial losses'\r\n        : previous?.state === 'missing' && amounts.profit > 0 ? 'Profit after the reporting gap'\r\n        : previous?.suspect ? 'Figures reported after review period'\r\n        : yoy.value !== null && yoy.value > 0 ? 'Revenue growth'\r\n        : yoy.value !== null && yoy.value < 0 ? 'Revenue decline'\r\n        : amounts.profit < 0 ? 'Loss reported' : amounts.profit === 0 ? 'Break-even reported' : 'Profit reported'\r\n      if (highest) {\r\n        insight = amounts.profit < 0\r\n          ? 'Revenue of ' + formatLakh(amounts.revenue) + ' is the highest among unflagged accounts. The reported loss of ' + formatLakh(-amounts.profit) + ' is among the smallest.'\r\n          : amounts.profit === 0\r\n            ? 'Revenue of ' + formatLakh(amounts.revenue) + ' is the highest among unflagged accounts. Reported profit was zero.'\r\n            : 'Revenue of ' + formatLakh(amounts.revenue) + ' and profit of ' + formatLakh(amounts.profit) + ' are the highest among unflagged accounts.'\r\n        if (previous?.suspect) insight += ' Prior-year comparisons are withheld pending review.'\r\n        else if (previous && previous.state !== 'available') insight += ' A consecutive comparison is unavailable.'\r\n        else if (profit.transition === 'loss-to-profit') insight += ' The previous year reported a loss.'\r\n      } else if (yoy.value !== null) {\r\n        const revenue = yoy.value === 0 ? 'Revenue was unchanged at ' + formatLakh(amounts.revenue) + '.'\r\n          : 'Revenue ' + (yoy.value > 0 ? 'rose ' : 'fell ') + formatPercent(Math.abs(yoy.value)) + ' to ' + formatLakh(amounts.revenue) + '.'\r\n        insight = revenue + ' ' + profitDescription(amounts.profit, profit.change.value === null ? undefined : previousAmounts?.profit ?? undefined)\r\n      } else {\r\n        insight = profitDescription(amounts.profit, profit.change.value === null ? undefined : previousAmounts?.profit ?? undefined)\r\n        if (previous?.suspect) insight += ' Prior-year comparisons are withheld pending review.'\r\n        else if (previous && previous.state !== 'available') insight += ' A consecutive comparison is unavailable.'\r\n        else if (previousAmounts?.revenue !== null && previousAmounts?.revenue !== undefined && previousAmounts.revenue <= 0) {\r\n          insight += ' Revenue growth is unavailable because the prior base is not positive.'\r\n        }\r\n      }\r\n    }\r\n    return { period, ...amounts, margin: reportedMargin(period), yoy, profitComparison: profit, milestone, insight }\r\n  })\r\n}\r\n\r\n/** A short narrative based on observed accounts and their quality status. */\r\nexport function financialOverview(periods: Period[]): string {\r\n  const ordered = orderedPeriods(periods)\r\n  const usable = ordered.filter(reliable)\r\n  const latest = ordered[ordered.length - 1]\r\n  if (!latest) return 'No financial accounts are available to describe the company’s performance.'\r\n  const sentences: string[] = []\r\n  const first = usable[0]\r\n  let firstProfit: Period | undefined\r\n  if (first) {\r\n    const initial = reportedAmounts(first).profit\r\n    if (initial !== null && initial < 0) {\r\n      firstProfit = usable.find(p => (financialYearStart(p.year) ?? 0) > (financialYearStart(first.year) ?? 0) && (reportedAmounts(p).profit ?? 0) > 0)\r\n      if (firstProfit) {\r\n        const consecutive = financialYearStart(firstProfit.year) === (financialYearStart(first.year) ?? 0) + 1\r\n        sentences.push('An initial loss in ' + yearText(first.year) +\r\n          (consecutive ? ' gave way to profit in ' : ' was followed by profit by ') + yearText(firstProfit.year) + '.')\r\n      } else sentences.push('The first unflagged accounts reported a loss in ' + yearText(first.year) + '.')\r\n    } else if (initial !== null) {\r\n      if (initial > 0) firstProfit = first\r\n      sentences.push(initial > 0\r\n        ? 'The earliest unflagged accounts reported a profit in ' + yearText(first.year) + '.'\r\n        : 'The earliest unflagged accounts broke even in ' + yearText(first.year) + '.')\r\n    }\r\n  }\r\n  firstProfit ??= usable.find(p => (reportedAmounts(p).profit ?? 0) > 0)\r\n  if (firstProfit) {\r\n    const profitYear = financialYearStart(firstProfit.year) ?? 0\r\n    const setback = usable.find(p => (financialYearStart(p.year) ?? 0) > profitYear && (reportedAmounts(p).profit ?? 0) < 0)\r\n    if (setback) {\r\n      const recovery = usable.find(p => (financialYearStart(p.year) ?? 0) > (financialYearStart(setback.year) ?? 0) && (reportedAmounts(p).profit ?? 0) > 0)\r\n      sentences.push('A later loss in ' + yearText(setback.year) +\r\n        (recovery ? ' was followed by reported profit by ' + yearText(recovery.year) + '.' : ' has no later reported profit in the unflagged accounts.'))\r\n    }\r\n  }\r\n  if (highestRevenueAndProfit(latest, ordered)) {\r\n    const profit = reportedAmounts(latest).profit!\r\n    sentences.push(profit < 0\r\n      ? 'The latest accounts show the highest revenue among unflagged years, with a loss among the smallest reported.'\r\n      : profit === 0 ? 'The latest accounts show the highest revenue among unflagged years and zero reported profit.'\r\n      : 'The latest accounts show the highest revenue and profit among unflagged years.')\r\n  } else if (latest.suspect) sentences.push('The latest reported figures need review.')\r\n  else if (latest.state !== 'available') sentences.push('The latest period has no reliable account for comparison.')\r\n  else {\r\n    const profit = reportedAmounts(latest).profit\r\n    if (profit !== null) sentences.push('The latest accounts report ' + (profit < 0 ? 'a loss' : profit > 0 ? 'a profit' : 'break-even profit') + '.')\r\n  }\r\n  const missing = ordered.filter(p => p.state === 'missing')\r\n  const flagged = ordered.filter(p => p.suspect)\r\n  const unavailableCount = ordered.filter(p => p.state === 'invalid' || p.state === 'ambiguous').length\r\n  const limits = [\r\n    missing.length ? (missing.length === 1 ? 'missing accounts for ' + yearText(missing[0]!.year) : missing.length + ' missing years') : '',\r\n    flagged.length ? (flagged.length === 1 ? 'unusual figures in ' + yearText(flagged[0]!.year) : flagged.length + ' unusual reported years') : '',\r\n    unavailableCount ? 'unverified accounts' : '',\r\n  ].filter(Boolean)\r\n  if (limits.length) sentences.push('Comparisons are limited by ' + new Intl.ListFormat('en', { type: 'conjunction' }).format(limits) + '.')\r\n  return sentences.join(' ')\r\n}\r\nimport type { Filing } from './schema.js'\r\n\r\nexport type IssueCode = 'DQ-01' | 'DQ-02' | 'DQ-03' | 'DQ-04' | 'DQ-05' |\r\n  'DQ-06' | 'DQ-07' | 'DQ-08' | 'DQ-09' | 'invalid-record' | 'id-conflict' | 'ambiguous-accounts'\r\nexport type Issue = {\r\n  code: IssueCode\r\n  kind: 'resolved' | 'warning' | 'error' | 'info'\r\n  message: string\r\n  indexes: number[]\r\n  years: string[]\r\n}\r\nexport type SourceRow = { index: number; raw: unknown; filedRaw: string }\r\nexport type RecordStatus = 'primary' | 'event' | 'superseded' | 'ambiguous' | 'conflict'\r\nexport type Evidence = {\r\n  filing: Filing\r\n  filed: string\r\n  sources: SourceRow[]\r\n  status: RecordStatus\r\n  amountsInr: { revenue: number; profit: number } | null\r\n}\r\nexport type Period = {\r\n  year: string\r\n  state: 'available' | 'missing' | 'ambiguous' | 'invalid'\r\n  record: Evidence | null\r\n  suspect: boolean\r\n}\r\nexport type Dataset = {\r\n  company: string\r\n  note: string | null\r\n  records: Evidence[]\r\n  events: Evidence[]\r\n  periods: Period[]\r\n  issues: Issue[]\r\n  rawCount: number\r\n  rejected: { index: number; raw: unknown }[]\r\n}\r\nexport type IngestionResult =\r\n  | { ok: true; data: Dataset }\r\n  | { ok: false; reason: string }\r\nimport { defineConfig } from 'vitest/config'\r\nimport { createHash } from 'node:crypto'\r\nimport { readFile } from 'node:fs/promises'\r\nimport react from '@vitejs/plugin-react'\r\nimport tailwindcss from '@tailwindcss/vite'\r\nimport type { PreviewServer, ViteDevServer } from 'vite'\r\nimport filings from './api/filings.js'\r\nimport { baselineHash } from './src/data/publication.js'\r\n\r\n// Exercise the same handler locally without a linked Vercel project.\r\nfunction localApi(server: ViteDevServer | PreviewServer) {\r\n  server.middlewares.use('/api/filings', async (req, res) => {\r\n    if (req.method === 'GET' && !process.env.FILESURE_READER_URL) {\r\n      // Static preview. No publication has been configured for this process.\r\n      res.writeHead(204, { 'Cache-Control': 'no-store' }).end()\r\n      return\r\n    }\r\n    const headers = new Headers()\r\n    const tag = req.headers['if-none-match']\r\n    if (tag) headers.set('If-None-Match', tag)\r\n    const response = await filings.fetch(new Request('http://localhost/api/filings', {\r\n      method: req.method ?? 'GET', headers,\r\n    }))\r\n    res.writeHead(response.status, Object.fromEntries(response.headers))\r\n    res.end(Buffer.from(await response.arrayBuffer()))\r\n  })\r\n}\r\n\r\nexport default defineConfig({\r\n  plugins: [react(), tailwindcss(), {\r\n    name: 'local-filings',\r\n    async buildStart() {\r\n      for (const file of ['filings.json', 'public/data/filings.json']) {\r\n        if (createHash('sha256').update(await readFile(file)).digest('hex') !== baselineHash) {\r\n          this.error('The immutable baseline changed in ' + file)\r\n        }\r\n      }\r\n    },\r\n    configureServer: localApi,\r\n    configurePreviewServer: localApi,\r\n  }],\r\n  build: {\r\n    rolldownOptions: {\r\n      output: {\r\n        codeSplitting: {\r\n          groups: [{ name: 'charts', test: /node_modules[\\\\/]recharts/ }],\r\n        },\r\n      },\r\n    },\r\n  },\r\n  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },\r\n})\r\nimport { useEffect, useState } from 'react'\r\n\r\nconst sections = [\r\n  ['overview', 'Overview'], ['performance', 'Financials'], ['journey', 'Journey'], ['quality', 'Data quality'],\r\n] as const\r\n\r\nexport function BrandMark() {\r\n  return (\r\n    <svg viewBox=\"0 0 36 36\" fill=\"none\" aria-hidden=\"true\" className=\"brand-mark\">\r\n      <rect width=\"36\" height=\"36\" rx=\"10\" fill=\"#087D72\" />\r\n      <path d=\"M8 23.5 17.9 18 28 23.5 18 29 8 23.5Z\" fill=\"#83D7C6\" />\r\n      <path d=\"M8 17.5 17.9 12 28 17.5 18 23 8 17.5Z\" fill=\"#C0F0DF\" />\r\n      <path d=\"M8 11.5 17.9 6 28 11.5 18 17 8 11.5Z\" fill=\"white\" />\r\n    </svg>\r\n  )\r\n}\r\n\r\nexport function Header() {\r\n  const [active, setActive] = useState<string>('overview')\r\n  useEffect(() => {\r\n    let frame = 0\r\n    const update = () => {\r\n      frame = 0\r\n      let current = 'overview'\r\n      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 72\r\n      for (const [id] of sections) {\r\n        const element = document.getElementById(id)\r\n        if (element && element.getBoundingClientRect().top <= headerHeight + 40) current = id\r\n      }\r\n      const height = document.documentElement.scrollHeight\r\n      if (height > window.innerHeight + 2 && window.scrollY + window.innerHeight >= height - 2 &&\r\n        document.getElementById('quality')) current = 'quality'\r\n      setActive(current)\r\n    }\r\n    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }\r\n    const initialSection = sections.find(([id]) => location.hash === '#' + id)\r\n    if (initialSection) {\r\n      document.getElementById(initialSection[0])?.scrollIntoView({ block: 'start' })\r\n    }\r\n    update()\r\n    window.addEventListener('scroll', schedule, { passive: true })\r\n    window.addEventListener('resize', schedule)\r\n    const observer = new ResizeObserver(schedule)\r\n    observer.observe(document.body)\r\n    return () => {\r\n      window.removeEventListener('scroll', schedule)\r\n      window.removeEventListener('resize', schedule)\r\n      observer.disconnect()\r\n      window.cancelAnimationFrame(frame)\r\n    }\r\n  }, [])\r\n  return (\r\n    <header className=\"site-header\">\r\n      <div className=\"header-inner page-width\">\r\n        <a className=\"brand\" href=\"#overview\" aria-label=\"FileSure, overview\">\r\n          <BrandMark /><span>FileSure</span>\r\n        </a>\r\n        <span className=\"header-divider\" aria-hidden=\"true\" />\r\n        <span className=\"workspace-label\">Company intelligence</span>\r\n        <nav aria-label=\"Company profile sections\">\r\n          {sections.map(([id, label]) => (\r\n            <a key={id} href={'#' + id} className={active === id ? 'nav-link active' : 'nav-link'}\r\n              aria-current={active === id ? 'location' : undefined}>{label}</a>\r\n          ))}\r\n        </nav>\r\n      </div>\r\n    </header>\r\n  )\r\n}\r\n@import \"tailwindcss\";\r\n@import \"@fontsource-variable/manrope\";\r\n\r\n:root {\r\n  font-family: \"Manrope Variable\", \"Segoe UI\", sans-serif;\r\n  color: #182c3d;\r\n  background: #f4f7f5;\r\n  font-synthesis: none;\r\n  text-rendering: optimizeLegibility;\r\n  -webkit-font-smoothing: antialiased;\r\n  --ink: #182c3d;\r\n  --muted: #536578;\r\n  --teal: #08796e;\r\n  --teal-dark: #056458;\r\n  --line: #dce5e1;\r\n  --surface: #fff;\r\n  --soft: #e8f3ef;\r\n  --warning: #855309;\r\n  --warning-bg: #fff4dc;\r\n}\r\n\r\n* { box-sizing: border-box; }\r\nhtml { scroll-behavior: smooth; scroll-padding-top: 100px; }\r\nbody { margin: 0; min-width: 0; line-height: 1.55; overflow-wrap: anywhere; }\r\nbutton, a, summary { -webkit-tap-highlight-color: transparent; }\r\nbutton, summary { cursor: pointer; }\r\na { color: inherit; text-decoration: none; }\r\nbutton { font: inherit; }\r\n:focus-visible { outline: 3px solid #08796e; outline-offset: 4px; }\r\nh1, h2, h3, h4, p, dl, dd { margin: 0; }\r\nsvg { flex-shrink: 0; }\r\n.page-width { width: min(100% - 96px, 1240px); margin-inline: auto; }\r\n.skip-link { position: fixed; top: 8px; left: 8px; z-index: 100; padding: 10px 16px; background: white; transform: translateY(-150%); }\r\n.skip-link:focus { transform: translateY(0); }\r\n\r\n.site-header { position: sticky; top: 0; z-index: 20; background: #fff; border-bottom: 1px solid var(--line); }\r\n.header-inner { min-height: 72px; display: flex; align-items: center; gap: 20px; }\r\n.brand, .footer-brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); font-weight: 800; letter-spacing: -1px; }\r\n.brand { font-size: 23px; white-space: nowrap; }\r\n.brand-mark { width: 36px; height: 36px; }\r\n.header-divider { height: 26px; width: 1px; background: #d7e0dc; }\r\n.workspace-label { color: var(--muted); font-size: 14px; font-weight: 600; white-space: nowrap; }\r\n.header-inner nav { display: flex; align-self: stretch; align-items: stretch; margin-left: auto; gap: 26px; }\r\n.nav-link { display: flex; align-items: center; border-bottom: 3px solid transparent; padding: 3px 2px 0; font-size: 14px; font-weight: 650; color: var(--muted); white-space: nowrap; }\r\n.nav-link:hover, .nav-link.active { color: var(--teal-dark); }\r\n.nav-link.active { border-bottom-color: var(--teal); }\r\n\r\n.main-content { padding-bottom: 72px; }\r\n.overview { padding-top: 39px; }\r\n.sync-status { margin-top: 12px; color: var(--teal-dark); font-size: 14px; font-weight: 600; text-wrap: pretty; }\r\n.sync-status.offline { color: var(--warning); }\r\n.eyebrow-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 15px; }\r\n.eyebrow { display: inline-flex; align-items: center; gap: 9px; color: var(--teal-dark); font-size: 11px; font-weight: 800; letter-spacing: 1.45px; line-height: 1.5; text-transform: uppercase; }\r\n.eyebrow-line { width: 25px; height: 3px; border-radius: 4px; background: var(--teal); }\r\n.fiction-label { display: inline-flex; align-items: center; gap: 7px; border: 1px solid #d3dfd9; border-radius: 30px; padding: 5px 11px; background: #fff; color: #536578; font-size: 12px; font-weight: 650; }\r\nh1 { font-size: clamp(32px, 3.65vw, 52px); line-height: 1.12; font-weight: 780; letter-spacing: -0.055em; color: #142b3c; }\r\n.overview-summary { margin-top: 13px; max-width: 1060px; color: #45596a; font-size: clamp(16px, 1.3vw, 18px); line-height: 1.65; }\r\n.overview-summary strong { color: var(--ink); font-weight: 750; }\r\n.profile-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 22px; margin-top: 17px; color: var(--muted); font-size: 13px; font-weight: 650; }\r\n.profile-meta > span, .profile-meta a { display: inline-flex; align-items: center; gap: 7px; }\r\n.profile-meta svg { color: #527168; }\r\n.profile-meta .review-link, .review-link svg { color: var(--teal-dark); }\r\n.review-link { text-decoration: underline; text-underline-offset: 3px; }\r\n.metrics-panel { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 27px; border: 1px solid var(--line); background: var(--surface); border-radius: 15px; overflow: hidden; }\r\n.metric { padding: 20px 26px 19px; min-width: 0; }\r\n.metric + .metric { border-left: 1px solid var(--line); }\r\n.metric-label { display: flex; align-items: center; gap: 9px; color: #435669; font-size: 14px; font-weight: 700; }\r\n.metric-icon { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 8px; color: var(--teal-dark); background: var(--soft); }\r\n.metric-value { margin-top: 11px; font-size: clamp(25px, 2.55vw, 38px); font-weight: 780; line-height: 1.2; letter-spacing: -0.055em; font-variant-numeric: tabular-nums; color: #152e3f; }\r\n.metric-value small { color: #526577; font-size: .48em; letter-spacing: -.02em; font-weight: 700; }\r\n.metric-caption { margin-top: 5px; font-size: 12px; color: var(--muted); font-weight: 600; }\r\n.quality-brief { display: flex; align-items: center; flex-wrap: wrap; gap: 7px 13px; margin-top: 12px; padding: 9px 3px; color: var(--muted); font-size: 13px; }\r\n.quality-brief-title { display: inline-flex; align-items: center; gap: 7px; color: var(--ink); font-weight: 750; }\r\n.quality-brief-title svg { color: var(--teal-dark); }\r\n.quality-brief-count { font-weight: 650; }\r\nimport { z } from 'zod'\r\n\r\nexport type Unit = 'rupees' | 'lakhs' | 'crores'\r\nconst text = z.string().min(1).max(4096)\r\nconst finite = z.number().finite()\r\nconst nonnegative = finite.nonnegative()\r\nconst inrAmount = nonnegative.refine(value => toPaise(value, 'rupees') !== null)\r\nconst count = nonnegative.int().max(Number.MAX_SAFE_INTEGER)\r\nconst common = {\r\n  id: text,\r\n  filed: text,\r\n  financial_year: z.string().nullable(),\r\n}\r\n\r\n// Unknown fields are retained in raw evidence, but do not affect domain values.\r\nexport const filingSchema = z.discriminatedUnion('form', [\r\n  z.object({ ...common, form: z.literal('Accounts'), financial_year: text,\r\n    unit: z.enum(['rupees', 'lakhs', 'crores']), revenue: finite, profit: finite,\r\n    note: text.optional() }),\r\n  z.object({ ...common, form: z.literal('Incorporation'),\r\n    directors: z.array(text).max(1000), capital_inr: inrAmount }),\r\n  z.object({ ...common, form: z.literal('Annual return'), financial_year: text, shareholders: count }),\r\n  z.object({ ...common, form: z.literal('Share allotment'), shares: count, raised_inr: inrAmount }),\r\n  z.object({ ...common, form: z.literal('Loan registered'), lender: text, amount_inr: inrAmount }),\r\n  z.object({ ...common, form: z.literal('Loan repaid'), lender: text, amount_inr: inrAmount }),\r\n  z.object({ ...common, form: z.literal('Director left'), name: text }),\r\n  z.object({ ...common, form: z.literal('Director joined'), name: text }),\r\n])\r\n\r\nexport const datasetSchema = z.object({\r\n  company: text,\r\n  note: z.string().max(4096).optional(),\r\n  filings: z.array(z.unknown()).max(100_000),\r\n})\r\n\r\nexport type Filing = z.infer<typeof filingSchema>\r\nexport type Accounts = Extract<Filing, { form: 'Accounts' }>\r\n\r\n/** Strict supported date formats, with calendar validation and no rollover. */\r\nexport function normalizeDate(value: string): string | null {\r\n  const iso = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value)\r\n  const local = /^(\\d{2})\\/(\\d{2})\\/(\\d{4})$/.exec(value)\r\n  if (!iso && !local) return null\r\n  const year = Number(iso ? iso[1] : local?.[3])\r\n  const month = Number(iso ? iso[2] : local?.[2])\r\n  const day = Number(iso ? iso[3] : local?.[1])\r\n  if (year < 1000 || month < 1 || month > 12 || day < 1) return null\r\n  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)\r\n  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]\r\n  if (day > (days[month - 1] ?? 0)) return null\r\n  return String(year) + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0')\r\n}\r\n\r\n/** A financial year must name two consecutive years. Bound the supported range\r\n * to keep gap generation predictable for untrusted input. */\r\nexport function financialYearStart(value: string): number | null {\r\n  const match = /^(\\d{4})-(\\d{2})$/.exec(value)\r\n  if (!match) return null\r\n  const year = Number(match[1])\r\n  if (year < 1900 || year > 2199 || Number(match[2]) !== (year + 1) % 100) return null\r\n  return year\r\n}\r\n\r\nexport function financialYearLabel(year: number): string {\r\n  return String(year) + '-' + String((year + 1) % 100).padStart(2, '0')\r\n}\r\n\r\n/** Supported amounts are at most INR 1 trillion in magnitude, to one paise.\r\n * Interpret the number's shortest decimal representation before scaling. */\r\nexport function toPaise(amount: number, unit: Unit): bigint | null {\r\n  if (!Number.isFinite(amount)) return null\r\n  const match = /^(-?)(\\d+)(?:\\.(\\d+))?(?:e([+-]?\\d+))?$/i.exec(String(amount))\r\n  if (!match) return null\r\n  const fraction = match[3] ?? ''\r\n  const exponent = Number(match[4] ?? 0) - fraction.length + 2 +\r\n    (unit === 'rupees' ? 0 : unit === 'lakhs' ? 5 : 7)\r\n  let value = BigInt((match[2] ?? '') + fraction)\r\n  if (exponent >= 0) value *= 10n ** BigInt(exponent)\r\n  else {\r\n    const divisor = 10n ** BigInt(-exponent)\r\n    if (value % divisor !== 0n) return null\r\n    value /= divisor\r\n  }\r\n  if (value > 100_000_000_000_000n) return null\r\n  return match[1] === '-' ? -value : value\r\n}\r\nexport function toInr(amount: number, unit: Unit): number | null {\r\n  const paise = toPaise(amount, unit)\r\n  return paise === null ? null : Number(paise) / 100\r\n}\r\n\r\nexport function inrToLakh(amount: number): number {\r\n  return amount / 100_000\r\n}\r\n","exit_code":1,"duration":{"secs":0,"nanos":571077500}},"started_at_ms":1798535459587,"completed_at_ms":1798535460158}}
~~~~

