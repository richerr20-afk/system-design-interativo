// Terminal Linux simulado (sem backend). Log falso estilo Mr. Robot.
export const ATTACKER_IP = '185.220.101.47';
function buildLog() {
  const lines = [];
  const good = [['03:12:04','Accepted password for richard from 192.168.0.15'],['07:58:11','Accepted publickey for richard from 192.168.0.15'],['08:01:37','Accepted password for leo from 192.168.0.22']];
  for (let i = 0; i < 44; i++) {
    const m = String(i % 60).padStart(2, '0'), s = String((i * 7) % 60).padStart(2, '0');
    const user = ['root','admin','ubuntu','oracle','test'][i % 5];
    lines.push(`Dec 28 02:${m}:${s} servidor sshd[${1200 + i}]: Failed password for ${user} from ${ATTACKER_IP} port ${41000 + i} ssh2`);
  }
  lines.push(`Dec 28 02:47:19 servidor sshd[1299]: Accepted password for root from ${ATTACKER_IP} port 41999 ssh2`);
  lines.push('Dec 28 02:48:02 servidor sudo: root : TTY=pts/0 ; PWD=/root ; COMMAND=/bin/bash');
  for (const [t, msg] of good) lines.push(`Dec 28 ${t} servidor sshd[900]: ${msg} port 51000 ssh2`);
  lines.push('Dec 28 09:15:44 servidor sshd[1500]: Failed password for richard from 192.168.0.15 port 52010 ssh2');
  return lines.sort().join('\n');
}
const AUTH_LOG = buildLog();
const FILES = {
  '/home/richard': ['documentos', 'projetos', 'notas.txt'],
  '/home/richard/documentos': ['contrato.pdf', 'orcamento.xlsx'],
  '/home/richard/projetos': ['roger-automacao', 'painel-richard-leo'],
  '/var/log': ['auth.log', 'syslog', 'kern.log'],
  '/etc': ['passwd', 'hosts', 'ssh'],
  '/tmp': ['.oculto.sh'],
};
const TEXT = {
  'notas.txt': 'Lembrar: backup toda segunda às 9h.\nEstudar Linux forense — Dia 1: grep no auth.log.',
  '/etc/hosts': '127.0.0.1 localhost\n192.168.0.10 servidor',
  '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nrichard:x:1000:1000:Richard:/home/richard:/bin/bash\nleo:x:1001:1001:Leo:/home/leo:/bin/bash',
};
export function createTerminal() {
  let cwd = '/home/richard';
  const history = [];
  const resolve = (p) => {
    if (!p) return cwd;
    if (p === '~') return '/home/richard';
    let abs = p.startsWith('/') ? p : cwd + '/' + p;
    const parts = [];
    for (const seg of abs.split('/')) { if (!seg || seg === '.') continue; if (seg === '..') parts.pop(); else parts.push(seg); }
    return '/' + parts.join('/');
  };
  const readFile = (p) => {
    const abs = resolve(p);
    if (abs === '/var/log/auth.log') return AUTH_LOG;
    if (TEXT[abs]) return TEXT[abs];
    if (TEXT[p]) return TEXT[p];
    return null;
  };
  function run(raw) {
    const input = raw.trim();
    if (!input) return '';
    history.push(input);
    // pipe simples: cmd1 | cmd2
    if (input.includes('|')) {
      const [a, b] = input.split('|').map(s => s.trim());
      const outA = run(a);
      const [cmdB, ...argsB] = b.split(/\s+/);
      if (cmdB === 'head') return outA.split('\n').slice(0, parseInt(argsB.find(x => /^\d+$/.test(x)) || '10')).join('\n');
      if (cmdB === 'tail') return outA.split('\n').slice(-10).join('\n');
      if (cmdB === 'grep') return outA.split('\n').filter(l => l.includes(argsB[0] || '')).join('\n');
      if (cmdB === 'wc') return String(outA ? outA.split('\n').length : 0);
      if (cmdB === 'sort') return outA.split('\n').sort().join('\n');
      if (cmdB === 'uniq') return [...new Set(outA.split('\n'))].join('\n');
      return `bash: ${cmdB}: comando não suportado no simulador`;
    }
    const [cmd, ...args] = input.split(/\s+/);
    const arg = args.filter(a => !a.startsWith('-')).join(' ');
    switch (cmd) {
      case 'help': return 'Comandos: ls, cd, pwd, cat, grep, head, tail, find, ps, ss, ip, last, whoami, id, sha256sum, clear, echo, history';
      case 'pwd': return cwd;
      case 'whoami': return 'richard';
      case 'id': return 'uid=1000(richard) gid=1000(richard) grupos=1000(richard),27(sudo)';
      case 'echo': return arg;
      case 'history': return history.map((h, i) => `  ${i + 1}  ${h}`).join('\n');
      case 'ls': {
        const dir = resolve(arg || '.');
        const items = FILES[dir];
        if (!items) return readFile(dir) !== null ? dir.split('/').pop() : `ls: não foi possível acessar '${arg}': Arquivo ou diretório inexistente`;
        if (args.some(a => a.includes('l'))) return items.map(f => `${f.includes('.') ? '-rw-r--r--' : 'drwxr-xr-x'} 1 richard richard ${f.length * 137} Dec 28 09:00 ${f}`).join('\n');
        return items.join('  ');
      }
      case 'cd': { const dir = resolve(arg || '~'); if (FILES[dir]) { cwd = dir; return ''; } return `bash: cd: ${arg}: Arquivo ou diretório inexistente`; }
      case 'cat': { const c = readFile(arg); return c ?? `cat: ${arg}: Arquivo ou diretório inexistente`; }
      case 'head': case 'tail': {
        const c = readFile(args.filter(a => !a.startsWith('-')).pop() || '');
        if (c === null) return `${cmd}: arquivo não encontrado`;
        const n = parseInt((args.find(a => /^-\d+$/.test(a)) || '-10').slice(1));
        const ls = c.split('\n'); return (cmd === 'head' ? ls.slice(0, n) : ls.slice(-n)).join('\n');
      }
      case 'grep': {
        const flags = args.filter(a => a.startsWith('-')).join('');
        const rest = args.filter(a => !a.startsWith('-'));
        const pattern = (rest[0] || '').replace(/^["']|["']$/g, '');
        const c = readFile(rest[1] || '');
        if (c === null) return `grep: ${rest[1] || ''}: Arquivo ou diretório inexistente`;
        const hits = c.split('\n').filter(l => flags.includes('i') ? l.toLowerCase().includes(pattern.toLowerCase()) : l.includes(pattern));
        return flags.includes('c') ? String(hits.length) : hits.join('\n');
      }
      case 'find': return '/var/log/auth.log\n/var/log/syslog\n/home/richard/notas.txt\n/tmp/.oculto.sh';
      case 'ps': return ['USER       PID %CPU %MEM COMANDO','root         1  0.0  0.1 /sbin/init','richard   1024  0.3  1.2 node servidor.js','root      1299  0.0  0.2 sshd: root@pts/0','www-data  2048 87.4  2.1 /tmp/.oculto.sh  <-- CPU alta, rodando de /tmp!'].join('\n');
      case 'top': return 'top - 09:20:01 up 12 days, load average: 2.41\n  PID USER      %CPU COMANDO\n 2048 www-data  87.4 /tmp/.oculto.sh\n 1024 richard    0.3 node';
      case 'ss': return ['Estado  Endereço local   Processo','LISTEN  0.0.0.0:22       sshd','LISTEN  0.0.0.0:443      nginx','LISTEN  0.0.0.0:4444     .oculto.sh  <-- porta estranha!'].join('\n');
      case 'ip': return '2: eth0: <UP> mtu 1500\n    inet 192.168.0.10/24 brd 192.168.0.255 scope global eth0';
      case 'last': return [`root     pts/0        ${ATTACKER_IP}  Mon Dec 28 02:47   still logged in`,'leo      pts/1        192.168.0.22     Mon Dec 28 08:01 - 09:02','richard  pts/0        192.168.0.15     Mon Dec 28 07:58 - 10:15'].join('\n');
      case 'journalctl': return AUTH_LOG.split('\n').slice(-6).join('\n');
      case 'sha256sum': return `9f2c41aa07b3e5d18c6f0a44b72e91d03c58f7a6b1e204d93c8f5a17b6e0d4c2  ${arg || '/var/log/auth.log'}`;
      case 'sudo': return 'richard não está no arquivo sudoers neste simulador. Este incidente será reportado. 😉';
      case 'clear': return '\x1b[CLEAR]';
      default: return `bash: ${cmd}: comando não encontrado (digite help)`;
    }
  }
  return { run, prompt: () => `richard@servidor:${cwd.replace('/home/richard', '~')}$` };
}
