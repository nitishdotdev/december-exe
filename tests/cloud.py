"""Use the system TLS store via curl when Chromium lacks the cloud CA."""
import subprocess
def verified_route(page,base):
    def handle(route):
        url = route.request.url.split('#')[0]
        if not url.startswith(base.rstrip('/')+'/'):
            return route.abort()
        out = subprocess.check_output(['curl','-fsS','-D','-',url],timeout=20)
        while out.startswith(b'HTTP/'):
            head,out=out.split(b'\r\n\r\n',1)
        headers={}
        for line in head.decode('latin1').splitlines()[1:]:
            name,value=line.split(':',1)
            if name.lower() in ('content-type','content-security-policy','x-content-type-options'):
                headers[name]=value.strip()
        route.fulfill(status=200,body=out,headers=headers)
    page.route('**/*',handle)
