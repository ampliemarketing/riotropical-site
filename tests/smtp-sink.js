const {SMTPServer}=require('../server/node_modules/smtp-server');
const fs=require('fs');const DIR=process.env.MAIL_DIR||'/tmp/mails';fs.mkdirSync(DIR,{recursive:true});let n=0;
new SMTPServer({authOptional:true,disabledCommands:['STARTTLS'],onData(s,sess,cb){const c=[];s.on('data',d=>c.push(d));s.on('end',()=>{fs.writeFileSync(`${DIR}/${++n}.eml`,Buffer.concat(c));fs.writeFileSync(`${DIR}/${n}.rcpt`,sess.envelope.rcptTo.map(r=>r.address).join(','));cb()})}}).listen(2525,()=>console.log('sink 2525'));
