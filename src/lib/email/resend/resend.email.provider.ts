import type {
  IEmailProvider,
  SendOrderConfirmationParams,
  SendShippingUpdateParams,
  SendPasswordResetParams,
  SendOrderCancellationParams,
  SendOrderRefundParams,
  EmailSendResult,
} from '../interfaces/email.provider.interface';

export class ResendEmailProvider implements IEmailProvider {
  public readonly name = 'resend';
  private apiKey: string;
  private fromEmail: string;

  constructor(apiKey?: string, fromEmail?: string) {
    this.apiKey = apiKey || process.env['RESEND_API_KEY'] || '';
    this.fromEmail = fromEmail || process.env['RESEND_FROM_EMAIL'] || process.env['EMAIL_FROM'] || 'SB Giyim <siparis@sbgiyim.com>';
  }

  private getCarrierTrackingUrl(carrier: string, trackingNumber: string): string {
    const c = carrier.toLowerCase();
    if (c.includes('yurtiçi') || c.includes('yurtici')) {
      return `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${trackingNumber}`;
    }
    if (c.includes('mng')) {
      return `https://kargotakip.mngkargo.com.tr/?k=${trackingNumber}`;
    }
    if (c.includes('aras')) {
      return `https://www.araskargo.com.tr/kargo-takip?code=${trackingNumber}`;
    }
    if (c.includes('hepsijet')) {
      return `https://www.hepsijet.com/gonderi-takibi/${trackingNumber}`;
    }
    return `https://sbgiyim.com/account/orders`;
  }

  async sendOrderConfirmation(params: SendOrderConfirmationParams): Promise<EmailSendResult> {
    const formattedTotal = (params.order.totalAmount / 100).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    });

    const itemsHtml = (params.order.items ?? [])
      .map(
        (item) => `
        <tr style="border-bottom: 1px solid #EAE7E1;">
          <td style="padding: 12px 0; font-size: 13px; color: #111111;">
            <strong>${item.variant?.product?.name ?? 'Ürün'}</strong><br/>
            <span style="font-size: 11px; color: #666666;">Beden: ${item.variant?.size ?? '-'} | Renk: ${item.variant?.color ?? '-'}</span>
          </td>
          <td style="padding: 12px 0; font-size: 13px; color: #111111; text-align: center;">${item.quantity}</td>
          <td style="padding: 12px 0; font-size: 13px; color: #111111; text-align: right; font-family: monospace;">${((item.unitPrice * item.quantity) / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}</td>
        </tr>`,
      )
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"/></head>
      <body style="margin: 0; padding: 0; background-color: #F8F6F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8F6F0; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #EAE7E1; border-radius: 16px; overflow: hidden; padding: 40px; text-align: left;">
                <tr>
                  <td align="center" style="padding-bottom: 30px; border-bottom: 1px solid #EAE7E1;">
                    <h1 style="font-family: Georgia, serif; font-size: 26px; letter-spacing: 4px; margin: 0; color: #111111; text-transform: uppercase;">SB GİYİM</h1>
                    <p style="font-size: 11px; letter-spacing: 2px; color: #888888; margin: 5px 0 0 0; text-transform: uppercase;">Haute Couture & Ready-to-Wear</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 0 20px 0;">
                    <h2 style="font-family: Georgia, serif; font-size: 20px; color: #111111; margin: 0 0 10px 0;">Siparişiniz Alındı</h2>
                    <p style="font-size: 13px; color: #555555; line-height: 1.6; margin: 0 0 20px 0;">
                      Sayın ${params.customerName ?? 'Müşterimiz'},<br/>
                      Siparişiniz başarıyla oluşturuldu ve atölyemizde özenle hazırlanmak üzere işleme alındı.
                    </p>
                    <div style="background-color: #FBF9F6; border: 1px solid #EAE7E1; border-radius: 10px; padding: 16px; margin-bottom: 25px;">
                      <span style="font-size: 11px; color: #888888; text-transform: uppercase; letter-spacing: 1px; display: block;">Sipariş Numarası</span>
                      <strong style="font-size: 14px; font-family: monospace; color: #111111;">${params.order.id}</strong>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; margin-bottom: 25px;">
                      <thead>
                        <tr style="border-bottom: 2px solid #111111;">
                          <th style="padding: 8px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #111111; text-align: left;">Ürün</th>
                          <th style="padding: 8px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #111111; text-align: center;">Adet</th>
                          <th style="padding: 8px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #111111; text-align: right;">Tutar</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${itemsHtml}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colspan="2" style="padding: 16px 0 0 0; font-size: 14px; font-weight: bold; color: #111111;">Toplam Tutar</td>
                          <td style="padding: 16px 0 0 0; font-size: 16px; font-weight: bold; font-family: monospace; color: #111111; text-align: right;">${formattedTotal}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 20px; border-top: 1px solid #EAE7E1;">
                    <a href="https://sbgiyim.com/account/orders" style="display: inline-block; background-color: #111111; color: #FFFFFF; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">Siparişimi Görüntüle</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    return this.sendMail(params.to, `Sipariş Onayı #${params.order.id.slice(0, 8)} — SB Giyim`, html);
  }

  async sendShippingUpdate(params: SendShippingUpdateParams): Promise<EmailSendResult> {
    const trackingUrl = this.getCarrierTrackingUrl(params.carrier, params.trackingNumber);

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"/></head>
      <body style="margin: 0; padding: 0; background-color: #F8F6F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8F6F0; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #EAE7E1; border-radius: 16px; overflow: hidden; padding: 40px; text-align: left;">
                <tr>
                  <td align="center" style="padding-bottom: 30px; border-bottom: 1px solid #EAE7E1;">
                    <h1 style="font-family: Georgia, serif; font-size: 26px; letter-spacing: 4px; margin: 0; color: #111111; text-transform: uppercase;">SB GİYİM</h1>
                    <p style="font-size: 11px; letter-spacing: 2px; color: #888888; margin: 5px 0 0 0; text-transform: uppercase;">Haute Couture & Ready-to-Wear</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 0 20px 0;">
                    <h2 style="font-family: Georgia, serif; font-size: 20px; color: #111111; margin: 0 0 10px 0;">Siparişiniz Kargoya Verildi!</h2>
                    <p style="font-size: 13px; color: #555555; line-height: 1.6; margin: 0 0 20px 0;">
                      Sayın ${params.customerName ?? 'Müşterimiz'},<br/>
                      <strong>#${params.order.id}</strong> numaralı siparişiniz kargo firmasına teslim edilmiştir.
                    </p>
                    <div style="background-color: #FBF9F6; border: 1px solid #EAE7E1; border-radius: 10px; padding: 20px; margin-bottom: 25px;">
                      <div style="margin-bottom: 12px;">
                        <span style="font-size: 11px; color: #888888; text-transform: uppercase; letter-spacing: 1px; display: block;">Kargo Firması</span>
                        <strong style="font-size: 14px; color: #111111;">${params.carrier}</strong>
                      </div>
                      <div>
                        <span style="font-size: 11px; color: #888888; text-transform: uppercase; letter-spacing: 1px; display: block;">Kargo Takip Numarası</span>
                        <strong style="font-size: 15px; font-family: monospace; color: #111111;">${params.trackingNumber}</strong>
                      </div>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 10px;">
                    <a href="${trackingUrl}" target="_blank" style="display: inline-block; background-color: #111111; color: #FFFFFF; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">Kargomu Takip Et →</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    return this.sendMail(params.to, `Siparişiniz Kargoda #${params.order.id.slice(0, 8)} — SB Giyim`, html);
  }

  async sendPasswordReset(params: SendPasswordResetParams): Promise<EmailSendResult> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"/></head>
      <body style="margin: 0; padding: 0; background-color: #F8F6F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8F6F0; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #EAE7E1; border-radius: 16px; overflow: hidden; padding: 40px; text-align: left;">
                <tr>
                  <td align="center" style="padding-bottom: 30px; border-bottom: 1px solid #EAE7E1;">
                    <h1 style="font-family: Georgia, serif; font-size: 26px; letter-spacing: 4px; margin: 0; color: #111111; text-transform: uppercase;">SB GİYİM</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 0 20px 0;">
                    <h2 style="font-family: Georgia, serif; font-size: 20px; color: #111111; margin: 0 0 10px 0;">Şifre Sıfırlama Talebi</h2>
                    <p style="font-size: 13px; color: #555555; line-height: 1.6; margin: 0 0 25px 0;">
                      Hesabınız için bir şifre sıfırlama talebinde bulunuldu. Aşağıdaki bağlantıya tıklayarak yeni şifrenizi belirleyebilirsiniz.
                    </p>
                    <div align="center">
                      <a href="${params.resetUrl}" style="display: inline-block; background-color: #111111; color: #FFFFFF; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">Şifremi Sıfırla</a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    return this.sendMail(params.to, `Şifre Sıfırlama Talebi — SB Giyim`, html);
  }

  async sendOrderCancellation(params: SendOrderCancellationParams): Promise<EmailSendResult> {
    const formattedTotal = (params.order.totalAmount / 100).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    });

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"/></head>
      <body style="margin: 0; padding: 0; background-color: #F8F6F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8F6F0; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #EAE7E1; border-radius: 16px; overflow: hidden; padding: 40px; text-align: left;">
                <tr>
                  <td align="center" style="padding-bottom: 30px; border-bottom: 1px solid #EAE7E1;">
                    <h1 style="font-family: Georgia, serif; font-size: 26px; letter-spacing: 4px; margin: 0; color: #111111; text-transform: uppercase;">SB GİYİM</h1>
                    <p style="font-size: 11px; letter-spacing: 2px; color: #888888; margin: 5px 0 0 0; text-transform: uppercase;">Haute Couture & Ready-to-Wear</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 0;">
                    <h2 style="font-size: 18px; color: #111111; margin: 0 0 10px 0;">Siparişiniz İptal Edildi</h2>
                    <p style="font-size: 14px; color: #666666; line-height: 1.6; margin: 0 0 20px 0;">
                      Sayın ${params.customerName ?? 'Değerli Müşterimiz'},<br/>
                      <strong>#${params.order.id.slice(0, 8)}</strong> numaralı siparişiniz iptal edilmiştir.
                      ${params.reason ? `<br/>İptal Nedeni: ${params.reason}` : ''}
                    </p>
                    <div style="background-color: #F9F9F8; border-radius: 8px; padding: 15px; margin-bottom: 25px;">
                      <p style="margin: 0; font-size: 13px; color: #666666;">Sipariş Tutarı: <strong style="color: #111111;">${formattedTotal}</strong></p>
                      <p style="margin: 5px 0 0 0; font-size: 12px; color: #888888;">Eğer herhangi bir ödeme tahsil edildiyse, tutar bankanıza bağlı olarak 3-7 iş günü içinde hesabınıza iade edilecektir.</p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top: 20px; border-top: 1px solid #EAE7E1; text-align: center; font-size: 11px; color: #999999;">
                    © ${new Date().getFullYear()} SB Giyim. Tüm hakları saklıdır.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    return this.sendMail(params.to, `Sipariş İptal Bildirimi #${params.order.id.slice(0, 8)} — SB Giyim`, html);
  }

  async sendOrderRefund(params: SendOrderRefundParams): Promise<EmailSendResult> {
    const formattedRefund = (params.refundAmount / 100).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    });

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"/></head>
      <body style="margin: 0; padding: 0; background-color: #F8F6F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8F6F0; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #EAE7E1; border-radius: 16px; overflow: hidden; padding: 40px; text-align: left;">
                <tr>
                  <td align="center" style="padding-bottom: 30px; border-bottom: 1px solid #EAE7E1;">
                    <h1 style="font-family: Georgia, serif; font-size: 26px; letter-spacing: 4px; margin: 0; color: #111111; text-transform: uppercase;">SB GİYİM</h1>
                    <p style="font-size: 11px; letter-spacing: 2px; color: #888888; margin: 5px 0 0 0; text-transform: uppercase;">Haute Couture & Ready-to-Wear</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 0;">
                    <h2 style="font-size: 18px; color: #111111; margin: 0 0 10px 0;">İade İşleminiz Gerçekleştirildi</h2>
                    <p style="font-size: 14px; color: #666666; line-height: 1.6; margin: 0 0 20px 0;">
                      Sayın ${params.customerName ?? 'Değerli Müşterimiz'},<br/>
                      <strong>#${params.order.id.slice(0, 8)}</strong> numaralı siparişinize ait iade işlemi tamamlanmıştır.
                    </p>
                    <div style="background-color: #F9F9F8; border-radius: 8px; padding: 15px; margin-bottom: 25px;">
                      <p style="margin: 0; font-size: 14px; color: #111111;">İade Tutarı: <strong>${formattedRefund}</strong></p>
                      <p style="margin: 5px 0 0 0; font-size: 12px; color: #888888;">İade edilen tutar, ödeme yaptığınız kart veya hesaba bankanızın işlem sürelerine bağlı olarak 3-7 iş günü içinde yansıyacaktır.</p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top: 20px; border-top: 1px solid #EAE7E1; text-align: center; font-size: 11px; color: #999999;">
                    © ${new Date().getFullYear()} SB Giyim. Tüm hakları saklıdır.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    return this.sendMail(params.to, `Ödeme İade Bildirimi #${params.order.id.slice(0, 8)} — SB Giyim`, html);
  }

  private async sendMail(to: string, subject: string, html: string): Promise<EmailSendResult> {
    if (!this.apiKey) {
      // Offline / Local Development Mock Dispatch
      console.log(`[EmailService:Mock] To: ${to} | Subject: "${subject}"`);
      return {
        success: true,
        messageId: `msg_mock_${Date.now()}`,
      };
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.fromEmail,
          to: [to],
          subject,
          html,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`[EmailService] Resend API error: ${response.status} ${errText}`);
        return {
          success: false,
          error: `Resend API error (${response.status})`,
        };
      }

      const data = (await response.json()) as { id: string };
      return {
        success: true,
        messageId: data.id,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[EmailService] Network error:`, message);
      return {
        success: false,
        error: message,
      };
    }
  }
}
