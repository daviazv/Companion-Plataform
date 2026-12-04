import { readFile, appendFile } from 'node:fs/promises';
import { SMTPServer } from 'smtp-server';

const { SMOKE_TEST_INSTANCE, SMOKE_SMTP_DIR } = process.env;
if (SMOKE_TEST_INSTANCE !== 'true' || !SMOKE_SMTP_DIR) throw Error('Use uma instalação de testes isolada.');

const server = new SMTPServer({
  name: 'localhost',
  key: await readFile(SMOKE_SMTP_DIR + '/key.pem'),
  cert: await readFile(SMOKE_SMTP_DIR + '/cert.pem'),
  onAuth(auth, session, callback) {
    if (!session.secure || auth.username !== 'fixture-mail' || auth.password !== 'fixture-mail-password') {
      callback(Error('Credenciais de teste inválidas'));
      return;
    }
    callback(null, { user: 'fixture-mail' });
  },
  onData(stream, session, callback) {
    const chunks = [];
    stream.on('data', chunk => chunks.push(chunk));
    stream.on('error', callback);
    stream.on('end', () => {
      const note = { to: session.envelope.rcptTo.map(recipient => recipient.address), raw: Buffer.concat(chunks).toString('utf8') };
      appendFile(SMOKE_SMTP_DIR + '/mail.ndjson', JSON.stringify(note) + '\n', { mode: 0o600 })
        .then(() => callback(), () => callback(Error('Falha no arquivo de teste')));
    });
  },
});

server.listen(3061, '127.0.0.1');
