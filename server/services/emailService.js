const nodemailer = require('nodemailer');

// Create transporter for Yahoo Mail
const transporter = nodemailer.createTransport({
  service: 'yahoo',
  auth: {
    user: process.env.YAHOO_EMAIL,
    pass: process.env.YAHOO_PASSWORD
  }
});

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP email
const sendOTPEmail = async (email, otp, userName, type = 'password-reset') => {
  try {
    let subject, title, description, importantNote;

    if (type === 'registration') {
      subject = 'Email Verification OTP - Bookezy';
      title = 'Email Verification';
      description = 'Thank you for registering with Bookezy! Please use the verification code below to verify your email address and complete your account setup.';
      importantNote = 'This verification code will expire in 10 minutes. You need to verify your email to activate your account.';
    } else if (type === 'email-update') {
      subject = 'Email Update Verification - Bookezy';
      title = 'Email Update Verification';
      description = 'We received a request to update your email address for your Bookezy account. Please use the verification code below to verify your new email address.';
      importantNote = 'This verification code will expire in 10 minutes. You need to verify your new email to complete the update.';
    } else {
      subject = 'Password Reset OTP - Bookezy';
      title = 'Password Reset Verification';
      description = 'We received a request to reset your password for your Bookezy account. Please use the verification code below to complete the password reset process.';
      importantNote = 'This verification code will expire in 10 minutes for security reasons. If you didn\'t request this password reset, please ignore this email.';
    }

    const mailOptions = {
      from: `"Bookezy" <${process.env.YAHOO_EMAIL}>`,
      to: email,
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta name="color-scheme" content="light dark">
          <meta name="supported-color-schemes" content="light dark">
          <style type="text/css">
            :root {
              color-scheme: light dark;
              supported-color-schemes: light dark;
            }
          </style>
        </head>
        <body>
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
            
            <!-- Header section with same background as content -->
            <div style="background: white; padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">

            <h1 style="color: #00e5ff; margin: 0; font-size: 28px; font-weight: bold;">🍿Bookezy</h1>

              <p style="color: #666; margin: 10px 0 0 0; font-size: 16px; font-weight: bold;">${title}</p>
            </div>

            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #333; margin-top: 0; text-align: center;">Hello ${userName}!</h2>

              <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
                ${description}
              </p>

              <!-- OTP with same background as content, just bold styling -->
              <div style="text-align: center; margin: 30px 0;">
                <div style="display: inline-block; background: white; color: #333; padding: 15px 30px; border: 3px solid #00e5ff; border-radius: 8px; font-size: 24px; font-weight: bold; letter-spacing: 3px; font-family: 'Courier New', monospace;">
                  ${otp}
                </div>
              </div>

              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #00e5ff;">
                <p style="margin: 0; color: #666; font-size: 14px;">
                  <strong>Important:</strong> ${importantNote}
                </p>
              </div>

              <p style="color: #666; line-height: 1.6; margin-bottom: 10px;">
                If you're having trouble copying the code, you can also enter it manually in the app.
              </p>

              <p style="color: #666; line-height: 1.6;">
                For security reasons, please do not share this code with anyone.
              </p>
            </div>

            <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
              <p>This is an automated message from Bookezy. Please do not reply to this email.</p>
              <p>© 2025 Bookezy. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending OTP email:', error);
    throw new Error('Failed to send OTP email');
  }
};


// Generic email sending function
const sendEmail = async (to, subject, htmlContent) => {
  try {
    const mailOptions = {
      from: `"Bookezy" <${process.env.YAHOO_EMAIL}>`,
      to: to,
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta name="color-scheme" content="light dark">
          <meta name="supported-color-schemes" content="light dark">
          <style>
            body { margin: 0; padding: 0; font-family: Arial, sans-serif; }
          </style>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 20px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            <div style="background: white; padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 0px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h1 style="color: #00e5ff; margin: 0; font-size: 28px; font-weight: bold;">🍿Bookezy</h1>
            </div>
            
            <div style="padding: 30px; color: #333; line-height: 1.6;">
              ${htmlContent}
            </div>

            <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px; padding: 20px;">
              <p>This is an automated message from Bookezy. Please do not reply to this email.</p>
              <p>© 2025 Bookezy. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending email:', error);
    throw new Error('Failed to send email: ' + error.message);
  }
};

module.exports = {
  generateOTP,
  sendOTPEmail,
  sendEmail
};
