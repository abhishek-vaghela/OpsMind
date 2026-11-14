
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly resend: Resend;

  constructor(private readonly configService: ConfigService) {
    this.resend = new Resend(
      this.configService.getOrThrow<string>('RESEND_API_KEY'),
    );
  }

  async sendEmail(
    to: string,
    subject: string,
    html: string,
  ) {
    const { data, error } = await this.resend.emails.send({
      from: 'OpsMind <onboarding@resend.dev>',
      to,
      subject,
      html,
    });

    if (error) {
      throw new Error(`Email delivery failed: ${error.message}`);
    }

    return {
      message: 'Email sent successfully',
      emailId: data?.id,
    };
  }
}
