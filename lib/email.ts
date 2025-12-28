import nodemailer from 'nodemailer';

// Lazy-load transporter to avoid build errors
let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  // Check if credentials exist before trying to create a transporter
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  if (!transporter) {
    const port = parseInt(process.env.SMTP_PORT || '587');
    const secure = port === 465;

    // Debug logging
    if (process.env.NODE_ENV !== 'production') {
      const pass = process.env.SMTP_PASS || '';
      console.log('📧 SMTP Config Check:', {
        host: process.env.SMTP_HOST,
        port,
        secure,
        user: process.env.SMTP_USER,
        passLength: pass.length,
        containsSpecial: /[!@#$%^&*]/.test(pass) // Check for special chars
      });
    }

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

// Verify connection configuration
export async function verifyEmailConnection() {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.log('Skipping email verification: No SMTP credentials configured.');
      return true;
    }
    await transporter.verify();
    return true;
  } catch (error) {
    console.error('Email connection failed:', error);
    return false;
  }
}

// Send contact form email
export async function sendContactFormEmail(data: {
  name: string;
  email: string;
  message: string;
}) {
  const { name, email, message } = data;

  // Email to admin
  const adminEmailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.ADMIN_EMAIL || process.env.SMTP_USER,
    subject: `New Contact Form Submission from ${name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Contact Form Submission</h2>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Message:</strong></p>
          <div style="background: white; padding: 15px; border-radius: 4px; margin-top: 10px;">
            ${message.replace(/\n/g, '<br>')}
          </div>
        </div>
        <p style="color: #666; font-size: 14px;">
          This message was sent from the Certification Practice Platform contact form.
        </p>
      </div>
    `,
  };

  // Confirmation email to user
  const userEmailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Thank you for contacting us - Certification Practice Platform',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Thank you for your message!</h2>
        <p>Hi ${name},</p>
        <p>We've received your message and will get back to you as soon as possible.</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Your message:</h3>
          <div style="background: white; padding: 15px; border-radius: 4px;">
            ${message.replace(/\n/g, '<br>')}
          </div>
        </div>
        
        <p>Best regards,<br>
        The Certification Practice Platform Team</p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        <p style="color: #666; font-size: 14px;">
          This is an automated confirmation email. Please do not reply to this email.
        </p>
      </div>
    `,
  };

  try {
    // Check if transporter exists (credentials are valid)
    const transporter = getTransporter();
    if (!transporter) {
      console.log('Mocking contact emails (No credentials):', { admin: adminEmailOptions.subject, user: userEmailOptions.to });
      return { success: true };
    }

    // Send both emails
    await Promise.all([
      transporter.sendMail(adminEmailOptions),
      transporter.sendMail(userEmailOptions),
    ]);
    return { success: true };
  } catch (error: any) {
    // If authentication fails, log it clearly but don't break the app flow
    if (error.code === 'EAUTH') {
      console.warn('⚠️  Email authentication failed. Please check SMTP_USER and SMTP_PASS in your .env file.');
      console.warn('   Continuing in mock mode (email not actually sent).');
      return { success: true };
    }

    console.error('Failed to send email:', error);
    // Return failure instead of throwing to allow caller to handle gracefully
    return { success: false, error: 'Email sending failed' };
  }
}

// Send password reset email
export async function sendPasswordResetEmail(email: string, resetToken: string) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${resetToken}`;

  const emailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Password Reset - Certification Practice Platform',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>You requested a password reset for your Certification Practice Platform account.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Reset Password
          </a>
        </div>
        
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p style="word-break: break-all; color: #666;">${resetUrl}</p>
        
        <p><strong>This link will expire in 24 hours.</strong></p>
        
        <p>If you didn't request this password reset, please ignore this email.</p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        <p style="color: #666; font-size: 14px;">
          This email was sent from Certification Practice Platform.
        </p>
      </div>
    `,
  };

  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.log('Mocking password reset email (No credentials):', { to: email, link: resetUrl });
      return { success: true };
    }

    await transporter.sendMail(emailOptions);
    return { success: true };
  } catch (error: any) {
    if (error.code === 'EAUTH') {
      console.warn('⚠️  Email authentication failed (Password Reset). Check .env credentials.');
      return { success: true };
    }
    console.error('Failed to send password reset email:', error);
    return { success: false, error: 'Failed to send password reset email' };
  }
}