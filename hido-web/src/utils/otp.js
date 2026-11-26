
import 'dotenv/config';

import {
  randomInt,
  createHmac,
  timingSafeEqual
} from 'node:crypto';

// Tạo OTP ngẫu nhiên gồm 6 chữ số
export function createOtp() {
  const number = randomInt(0, 1000000);

  return String(number).padStart(6, '0');
}

// Băm OTP trước khi lưu vào Session
export function hashOtp(otp) {
  const secret = process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error('Thiếu SESSION_SECRET trong .env');
  }

  return createHmac('sha256', secret)
    .update(`hido-register-otp:${otp}`)
    .digest('hex');
}

// Kiểm tra OTP khách hàng nhập
export function verifyOtp(inputOtp, savedHash) {
  // OTP phải gồm đúng 6 chữ số
  if (
    typeof inputOtp !== 'string' ||
    !/^\d{6}$/.test(inputOtp) ||
    typeof savedHash !== 'string' ||
    !/^[0-9a-f]{64}$/.test(savedHash)
  ) {
    return false;
  }

  const inputHash = hashOtp(inputOtp);

  return timingSafeEqual(
    Buffer.from(inputHash, 'hex'),
    Buffer.from(savedHash, 'hex')
  );
}
