const amqp = require('amqplib');

const mqUser = process.env.RABBITMQ_USER || 'guest';
const mqPassword = process.env.RABBITMQ_PASSWORD || 'guest';
const mqHost = process.env.RABBITMQ_HOST || 'localhost';
const mqPort = process.env.RABBITMQ_PORT || 5672;

let connection = null;
let channel = null;

/**
 * Mendapatkan channel aktif (menginisialisasi jika belum ada).
 */
const getChannel = async () => {
  if (channel) return channel;

  const url = `amqp://${mqUser}:${mqPassword}@${mqHost}:${mqPort}`;
  try {
    connection = await amqp.connect(url);
    channel = await connection.createChannel();
    
    connection.on('error', (err) => {
      console.error('❌ RabbitMQ connection error:', err.message);
      channel = null;
      connection = null;
    });

    connection.on('close', () => {
      console.log('🚪 RabbitMQ connection closed');
      channel = null;
      connection = null;
    });

    console.log('✅ RabbitMQ connected successfully');
    return channel;
  } catch (err) {
    console.error('❌ RabbitMQ connection failure:', err.message);
    throw err;
  }
};

/**
 * Mengirim payload JSON ke queue tertentu.
 */
const publishToQueue = async (queueName, payload) => {
  try {
    const ch = await getChannel();
    await ch.assertQueue(queueName, { durable: true });
    
    const messageBuffer = Buffer.from(JSON.stringify(payload));
    ch.sendToQueue(queueName, messageBuffer, { persistent: true });
    
    console.log(`[MQ Publisher] Sent message to ${queueName}:`, payload);
  } catch (err) {
    console.error(`[MQ Publisher] Failed to publish message to ${queueName}:`, err.message);
    // Kita tidak ingin melempar error agar request utama user tetap sukses jika MQ mati sementara,
    // atau jika itu error fatal, sesuaikan. Di case Dicoding ini, kita bisa logs error-nya.
  }
};

module.exports = {
  publishToQueue,
};
