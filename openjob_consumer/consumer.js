// ============================================================
// FILE: consumer.js
// FUNGSI: Standalone RabbitMQ consumer untuk kirim email notifikasi
// Jalankan dengan: node consumer.js
// ============================================================

require('dotenv').config();
const amqp = require('amqplib');
const nodemailer = require('nodemailer');
const pool = require('./src/db/pool');

const queueName = 'application_notifications';

// Konfigurasi Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT, 10) || 587,
  secure: parseInt(process.env.MAIL_PORT, 10) === 465, // true untuk 465, false untuk port lainnya
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false, // Menghindari isu SSL self-signed certificates local dev
  },
});

async function startConsumer() {
  const mqUser = process.env.RABBITMQ_USER || 'guest';
  const mqPassword = process.env.RABBITMQ_PASSWORD || 'guest';
  const mqHost = process.env.RABBITMQ_HOST || 'localhost';
  const mqPort = process.env.RABBITMQ_PORT || 5672;
  const url = `amqp://${mqUser}:${mqPassword}@${mqHost}:${mqPort}`;

  try {
    console.log('🔄 Menghubungkan ke RabbitMQ...');
    const connection = await amqp.connect(url);
    const channel = await connection.createChannel();

    await channel.assertQueue(queueName, { durable: true });
    console.log(`✅ Berhasil terhubung. Menunggu pesan di antrean: "${queueName}"`);

    channel.consume(queueName, async (msg) => {
      if (!msg) return;

      let payload;
      try {
        payload = JSON.parse(msg.content.toString());
        console.log('[MQ Consumer] Menerima pesan:', payload);

        const { application_id } = payload;
        if (!application_id) {
          console.warn('⚠️ Payload tidak memiliki application_id. Mengabaikan...');
          channel.ack(msg);
          return;
        }

        // 1. Ambil detail lamaran (join ke jobs, users pelamar, dan companies)
        const appResult = await pool.query(
          `SELECT 
            a.id AS application_id,
            a.created_at AS application_date,
            u.name AS applicant_name,
            u.email AS applicant_email,
            j.title AS job_title,
            c.user_id AS company_owner_id
           FROM applications a
           LEFT JOIN users u ON a.user_id = u.id
           LEFT JOIN jobs j ON a.job_id = j.id
           LEFT JOIN companies c ON j.company_id = c.id
           WHERE a.id = $1`,
          [application_id]
        );

        if (appResult.rowCount === 0) {
          console.warn(`⚠️ Lamaran dengan ID ${application_id} tidak ditemukan.`);
          channel.ack(msg);
          return;
        }

        const appDetails = appResult.rows[0];

        // 2. Ambil detail pemilik job (user_id dari company)
        const ownerResult = await pool.query(
          'SELECT name, email FROM users WHERE id = $1',
          [appDetails.company_owner_id]
        );

        if (ownerResult.rowCount === 0) {
          console.warn(`⚠️ Pemilik job dengan user_id ${appDetails.company_owner_id} tidak ditemukan.`);
          channel.ack(msg);
          return;
        }

        const ownerDetails = ownerResult.rows[0];

        // 3. Kirim email ke pemilik job
        const mailOptions = {
          from: `"OpenJob Notifications" <${process.env.MAIL_USER}>`,
          to: ownerDetails.email,
          subject: `[OpenJob] Lamaran Baru: ${appDetails.job_title}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #ddd; border-radius: 8px;">
              <h2 style="color: #4F46E5;">Halo, ${ownerDetails.name}!</h2>
              <p>Ada pelamar baru untuk lowongan pekerjaan Anda: <b>${appDetails.job_title}</b>.</p>
              
              <div style="background: #F3F4F6; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <h4 style="margin-top: 0; color: #111827;">Detail Pelamar:</h4>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 4px 0; font-weight: bold; width: 140px;">Nama Pelamar:</td>
                    <td style="padding: 4px 0;">${appDetails.applicant_name}</td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 0; font-weight: bold;">Email Pelamar:</td>
                    <td style="padding: 4px 0;"><a href="mailto:${appDetails.applicant_email}">${appDetails.applicant_email}</a></td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 0; font-weight: bold;">Tanggal Melamar:</td>
                    <td style="padding: 4px 0;">${new Date(appDetails.application_date).toLocaleDateString('id-ID', { dateStyle: 'long' })}</td>
                  </tr>
                </table>
              </div>
              
              <p>Silakan login ke sistem OpenJob untuk melihat detail resume dan cover letter pelamar.</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
              <p style="font-size: 12px; color: #6B7280;">Ini adalah email otomatis dari OpenJob API. Harap tidak membalas email ini secara langsung.</p>
            </div>
          `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`📧 Email berhasil dikirim ke pemilik job (${ownerDetails.email}):`, info.messageId);

        // Acknowledge pesan sukses diproses
        channel.ack(msg);
      } catch (err) {
        console.error('❌ Error memproses pesan dari queue:', err.message);
        // Tolak pesan dan kembalikan ke antrean (requeue) agar dicoba kembali nanti
        channel.nack(msg, false, true);
      }
    });

  } catch (err) {
    console.error('❌ Gagal menjalankan consumer:', err.message);
    console.log('🔄 Mencoba menghubungkan kembali dalam 5 detik...');
    setTimeout(startConsumer, 5000);
  }
}

startConsumer();
