/**
 * Simulated email sending utility.
 * In production, this would use nodemailer or a service like SendGrid.
 * For this project, it simulates async email delivery.
 */

async function sendEmail({ to, subject, body }) {
  // Simulate async email sending with a short delay
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`[Email Sent] To: ${to} | Subject: ${subject}`);
      resolve({ success: true, to, subject });
    }, 100);
  });
}

module.exports = { sendEmail };
