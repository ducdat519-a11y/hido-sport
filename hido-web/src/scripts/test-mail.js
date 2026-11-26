
import 'dotenv/config';
import transporter from '../config/mail.js';

async function testMail() {
  try {
    const sender = process.env.MAIL_USER;
    const recipient = process.env.TEST_MAIL_TO;

    if (
      !sender ||
      !process.env.MAIL_APP_PASSWORD ||
      !recipient
    ) {
      throw new Error('Thiếu cấu hình Gmail trong file .env');
    }

    // Kiểm tra kết nối Gmail
    await transporter.verify();

    console.log('Kết nối Gmail thành công!');

    // Gửi email thử nghiệm
    const info = await transporter.sendMail({
      from: `"HIDO Sport" <${sender}>`,
      to: recipient,
      subject: 'HIDO Sport - Kiểm tra gửi email',
      text: 'Xin chào! HIDO Sport đã gửi email thử nghiệm thành công.'
    });

    console.log('Đã gửi email đến:', recipient);
    console.log('Message ID:', info.messageId);

  } catch (error) {
    console.error('Lỗi gửi Gmail:', error.message);
    process.exitCode = 1;
  }
}

testMail();
