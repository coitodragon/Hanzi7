# Replace old src contents (from git HEAD) with new ones inside build.yml index.html and docs/index.html
import subprocess,re
files=['app.js','data.js','style.css','license.js','engine.html']
old={f:subprocess.check_output(['git','show','HEAD:src/'+f]).decode() for f in files}
new={f:open('src/'+f).read() for f in files}
def sub(text,ind=''):
    for f in files:
        if old[f]==new[f]: continue
        o=old[f].rstrip('\n'); n=new[f].rstrip('\n')
        if ind:
            o='\n'.join((ind+l) if l else l for l in o.split('\n')); n='\n'.join((ind+l) if l else l for l in n.split('\n'))
        assert text.count(o)==1,(f,text.count(o)); text=text.replace(o,n)
    return text
p='.github/workflows/build.yml'; t=sub(open(p).read(),' '*10); open(p,'w').write(t)
p='docs/index.html'; t=sub(open(p).read()); open(p,'w').write(t)
