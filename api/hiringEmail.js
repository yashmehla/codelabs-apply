const QRCode = require('qrcode');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function linkifyEscapedText(text) {
  const escaped = escapeHtml(text);
  return escaped.replace(
    /(https?:\/\/[^\s<>"']+)/gi,
    '<a href="$1" target="_blank" style="color: #BC363E; font-weight: 600; text-decoration: underline; word-break: break-all;">$1</a>'
  );
}

function buildModernEmailShell({
  title,
  preheader,
  pillText,
  pillColor = '#4ADE80',
  pillBg = 'rgba(34, 197, 94, 0.12)',
  pillBorder = 'rgba(74, 222, 128, 0.35)',
  eyebrowText,
  eyebrowColor = '#16A34A',
  heroTitle,
  bodyHtml,
  helperText = 'Have any questions? Reach us at'
}) {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>${escapeHtml(title)} - CodeLABS</title>

  <!--[if !mso]><!-->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap" rel="stylesheet">
  <!--<![endif]-->

  <style>
    :root {
      color-scheme: light only;
      supported-color-schemes: light only;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      height: 100% !important;
      width: 100% !important;
      background-color: #141413 !important;
      background-image: linear-gradient(#141413, #141413) !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      -ms-text-size-adjust: 100%;
      -webkit-text-size-adjust: 100%;
    }
    div[style*="margin: 16px 0"] { margin: 0 !important; }
    table, td { mso-table-lspace: 0pt !important; mso-table-rspace: 0pt !important; }
    table { border-spacing: 0 !important; border-collapse: collapse !important; table-layout: fixed !important; margin: 0 auto !important; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    a { color: #D6454E; text-decoration: none; }
    a:hover { text-decoration: underline !important; }

    /* Mobile Dark Mode Hardening (Apple Mail, Outlook [data-ogsb]/[data-ogsc], Gmail) */
    @media (prefers-color-scheme: dark) {
      .dm-outer-bg { background-color: #141413 !important; background-image: linear-gradient(#141413, #141413) !important; }
      .dm-card-bg { background-color: #FBF9F5 !important; background-image: linear-gradient(#FBF9F5, #FBF9F5) !important; color: #2C2A26 !important; }
      .dm-card-bar { background-color: #F4F2EB !important; background-image: linear-gradient(#F4F2EB, #F4F2EB) !important; }
      .dm-docket-bg { background-color: #141413 !important; background-image: linear-gradient(#141413, #141413) !important; }
      .dm-docket-top { background-color: #191816 !important; background-image: linear-gradient(#191816, #191816) !important; }
      .dm-pill-bg { background-color: #1E1E1C !important; background-image: linear-gradient(#1E1E1C, #1E1E1C) !important; }
      .dm-dark-ink { color: #141413 !important; }
      .dm-body-ink { color: #2C2A26 !important; }
      .dm-light-ink { color: #FAF9F5 !important; }
      .dm-muted-light { color: #B0AEA5 !important; }
    }
    [data-ogsb] .dm-outer-bg { background-color: #141413 !important; background-image: linear-gradient(#141413, #141413) !important; }
    [data-ogsb] .dm-card-bg { background-color: #FBF9F5 !important; background-image: linear-gradient(#FBF9F5, #FBF9F5) !important; }
    [data-ogsb] .dm-card-bar { background-color: #F4F2EB !important; background-image: linear-gradient(#F4F2EB, #F4F2EB) !important; }
    [data-ogsb] .dm-docket-bg { background-color: #141413 !important; background-image: linear-gradient(#141413, #141413) !important; }
    [data-ogsb] .dm-docket-top { background-color: #191816 !important; background-image: linear-gradient(#191816, #191816) !important; }
    [data-ogsc] .dm-dark-ink { color: #141413 !important; }
    [data-ogsc] .dm-body-ink { color: #2C2A26 !important; }
    [data-ogsc] .dm-light-ink { color: #FAF9F5 !important; }

    @media screen and (max-width: 600px) {
      .email-container {
        width: 100% !important;
        max-width: 100% !important;
        margin: auto !important;
        padding-left: 10px !important;
        padding-right: 10px !important;
      }
      .card-content { padding: 24px 18px !important; }
      .header-padding { padding: 24px 12px 16px 12px !important; }
      .hero-title { font-size: 26px !important; line-height: 1.25 !important; }
      .hero-logo { width: 42px !important; height: 42px !important; }
      .header-labs-img { width: 46px !important; height: 17px !important; }
      .signoff-labs-img { width: 31px !important; height: 11px !important; }
      .footer-labs-img { width: 20px !important; height: 7px !important; }
      .tag-pill { font-size: 9.5px !important; padding: 3px 8px !important; white-space: nowrap !important; }
      .terminal-topbar { padding: 10px 12px !important; }
      .terminal-table td {
        display: block !important;
        width: 100% !important;
        box-sizing: border-box !important;
        padding: 4px 12px !important;
      }
      .terminal-table td.term-label { padding-bottom: 1px !important; }
      .terminal-table td.term-val { padding-top: 0 !important; padding-bottom: 8px !important; }
      .cta-btn {
        width: 100% !important;
        display: block !important;
        box-sizing: border-box !important;
        text-align: center !important;
      }
      .footer-content { padding: 24px 12px !important; font-size: 11px !important; }
    }
  </style>
</head>
<body class="body dm-outer-bg" style="margin: 0; padding: 0; background-color: #141413; background-image: linear-gradient(#141413, #141413); -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
  <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all; font-family: sans-serif;">
    ${escapeHtml(preheader)}
  </div>

  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="dm-outer-bg" style="background-color: #141413; background-image: linear-gradient(#141413, #141413); min-height: 100%; padding: 28px 0 32px 0;">
    <tr>
      <td align="center" style="padding: 0 10px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="email-container" style="max-width: 580px; width: 100%; margin: 0 auto;">

          <!-- 1. HEADER / LOGO BAR -->
          <tr>
            <td class="header-padding" align="left" style="padding: 6px 4px 18px 4px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    <span style="display: inline-block; line-height: 1;">
                      <span style="font-family: 'Newsreader', Georgia, 'Times New Roman', serif; font-size: 25px; font-weight: 500; color: #D6454E; letter-spacing: -0.5px; vertical-align: baseline;">Code</span><img src="https://thecodelabs.org/assets/labs-wordmark-light.png" alt="LABS" width="52" height="19" class="header-labs-img" style="display: inline-block; width: 52px; height: 19px; border: 0; outline: none; vertical-align: baseline; margin-left: 3px;" />
                    </span>
                  </td>
                  <td align="right" style="vertical-align: middle; white-space: nowrap;">
                    <span class="tag-pill" style="display: inline-block; font-family: 'JetBrains Mono', 'SF Mono', Consolas, Monaco, monospace; font-size: 10.5px; font-weight: 700; color: ${pillColor}; background-color: ${pillBg}; border: 1px solid ${pillBorder}; padding: 5px 11px; border-radius: 9999px; letter-spacing: 0.4px; white-space: nowrap;">
                      ${escapeHtml(pillText)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 2. WARM CREAM PANEL -->
          <tr>
            <td>
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="dm-card-bg" style="background-color: #FBF9F5; background-image: linear-gradient(#FBF9F5, #FBF9F5); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 18px; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35); overflow: hidden;">
                <tr>
                  <td class="card-content dm-card-bg dm-body-ink" style="padding: 38px 34px 34px 34px; background-color: #FBF9F5; background-image: linear-gradient(#FBF9F5, #FBF9F5); color: #2C2A26;">

                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td align="left" style="vertical-align: middle;">
                          <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, Monaco, monospace; font-size: 11px; font-weight: 600; color: ${eyebrowColor}; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">
                            ${escapeHtml(eyebrowText)}
                          </div>
                          <h1 class="hero-title dm-dark-ink" style="margin: 0 0 22px 0; font-family: 'Newsreader', Georgia, 'Times New Roman', serif; font-size: 32px; font-weight: 500; color: #141413; line-height: 1.22; letter-spacing: -0.6px;">
                            ${escapeHtml(heroTitle)}
                          </h1>
                        </td>
                        <td align="right" style="vertical-align: top; width: 62px; padding-left: 10px; padding-bottom: 14px;">
                          <img src="https://thecodelabs.org/assets/logo-inverted.png" alt="CodeLABS Logo" width="52" height="52" class="hero-logo" style="display: block; width: 52px; height: 52px; border: 0; outline: none; border-radius: 8px;">
                        </td>
                      </tr>
                    </table>

                    ${bodyHtml}

                    <div style="height: 1px; background-color: #E8E5DC; margin: 24px 0 20px 0;"></div>

                    <div class="dm-body-ink" style="margin: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; color: #2C2A26;">
                      Warm regards,
                    </div>
                    <div class="dm-dark-ink" style="margin: 6px 0 0 0; line-height: 1.25; color: #141413;">
                      <span class="dm-dark-ink" style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; font-weight: 600; color: #141413; vertical-align: baseline;">Team </span><span style="font-family: 'Newsreader', Georgia, 'Times New Roman', serif; font-size: 17px; color: #BC363E; font-weight: 600; vertical-align: baseline;">Code</span><img src="https://thecodelabs.org/assets/labs-wordmark-dark.png" alt="LABS" width="34" height="12" class="signoff-labs-img" style="display: inline-block; width: 34px; height: 12.5px; border: 0; outline: none; vertical-align: baseline; margin-left: 2px;" />
                    </div>
                  </td>
                </tr>

                <tr>
                  <td class="dm-card-bar" style="background-color: #F4F2EB; background-image: linear-gradient(#F4F2EB, #F4F2EB); border-top: 1px solid #EAE7DC; padding: 14px 34px; text-align: center;">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td align="center" style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #6A6861;">
                          ${escapeHtml(helperText)}
                          <a href="mailto:codelabs@jmit.ac.in" style="color: #BC363E; font-weight: 600; text-decoration: none;">codelabs@jmit.ac.in</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 3. DOMAIN TRACK PILLS -->
          <tr>
            <td align="center" style="padding: 24px 8px 12px 8px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="width: auto !important; table-layout: auto !important; max-width: 100%;">
                <tr>
                  <td style="padding: 0 3px; white-space: nowrap;">
                    <span class="dm-pill-bg" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; color: #85837A; background-color: #1E1E1C; background-image: linear-gradient(#1E1E1C, #1E1E1C); border: 1px solid rgba(255, 255, 255, 0.08); padding: 4px 8px; border-radius: 9999px; white-space: nowrap;">
                      Development
                    </span>
                  </td>
                  <td style="padding: 0 3px; white-space: nowrap;">
                    <span class="dm-pill-bg" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; color: #85837A; background-color: #1E1E1C; background-image: linear-gradient(#1E1E1C, #1E1E1C); border: 1px solid rgba(255, 255, 255, 0.08); padding: 4px 8px; border-radius: 9999px; white-space: nowrap;">
                      AI &amp; ML
                    </span>
                  </td>
                  <td style="padding: 0 3px; white-space: nowrap;">
                    <span class="dm-pill-bg" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; color: #85837A; background-color: #1E1E1C; background-image: linear-gradient(#1E1E1C, #1E1E1C); border: 1px solid rgba(255, 255, 255, 0.08); padding: 4px 8px; border-radius: 9999px; white-space: nowrap;">
                      DSA &amp; CP
                    </span>
                  </td>
                  <td style="padding: 0 3px; white-space: nowrap;">
                    <span class="dm-pill-bg" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; color: #85837A; background-color: #1E1E1C; background-image: linear-gradient(#1E1E1C, #1E1E1C); border: 1px solid rgba(255, 255, 255, 0.08); padding: 4px 8px; border-radius: 9999px; white-space: nowrap;">
                      Media
                    </span>
                  </td>
                  <td style="padding: 0 3px; white-space: nowrap;">
                    <span class="dm-pill-bg" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 9.5px; color: #85837A; background-color: #1E1E1C; background-image: linear-gradient(#1E1E1C, #1E1E1C); border: 1px solid rgba(255, 255, 255, 0.08); padding: 4px 8px; border-radius: 9999px; white-space: nowrap;">
                      Ops
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 4. FOOTER -->
          <tr>
            <td class="footer-content" align="center" style="padding: 0 16px 16px 16px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; line-height: 1.6; color: #85837A; text-align: center;">
              <p style="margin: 0 0 6px 0; font-weight: 500; color: #B0AEA5;">
                Official Technical &amp; Computing Club
              </p>
              <p style="margin: 0 0 12px 0; max-width: 440px; margin-left: auto; margin-right: auto; color: #85837A;">
                Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT), Radaur, Haryana.
              </p>
              <p style="margin: 0; font-size: 11px; color: #605E57;">
                &copy; 2026 <span style="font-family: 'Newsreader', Georgia, 'Times New Roman', serif; color: #D6454E; font-weight: 500;">Code</span><img src="https://thecodelabs.org/assets/labs-wordmark-muted.png" alt="LABS" width="23" height="8" class="footer-labs-img" style="display: inline-block; width: 23px; height: 8.5px; border: 0; outline: none; vertical-align: baseline; margin-left: 1.5px;" /> JMIT &bull; <a href="mailto:codelabs@jmit.ac.in" style="color: #85837A; text-decoration: underline;">codelabs@jmit.ac.in</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildDocketCard({ candidateName, applicationId, domain, stageText, stageColor = '#4ADE80', docketBadge = 'ADVANCED', docketBadgeColor = '#4ADE80' }) {
  return `
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="dm-docket-bg" style="background-color: #141413; background-image: linear-gradient(#141413, #141413); border: 1px solid #2C2B27; border-radius: 12px; margin: 0 0 22px 0; overflow: hidden;">
      <tr>
        <td class="terminal-topbar dm-docket-top" style="padding: 12px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); background-color: #191816; background-image: linear-gradient(#191816, #191816);">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td align="left" style="vertical-align: middle; white-space: nowrap;">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: #EF4444; margin-right: 4px;"></span>
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: #EAB308; margin-right: 4px;"></span>
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: #22C55E; margin-right: 6px;"></span>
                <span style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, Monaco, monospace; font-size: 11px; font-weight: 600; color: #A8A69D; white-space: nowrap;">
                  Evaluation Docket
                </span>
              </td>
              <td align="right" style="vertical-align: middle; white-space: nowrap;">
                <span style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, Monaco, monospace; font-size: 11px; color: ${docketBadgeColor}; font-weight: 600; white-space: nowrap;">
                  ${escapeHtml(docketBadge)}
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding: 16px 16px 14px 16px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="terminal-table">
            <tr>
              <td class="term-label" width="40%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 5px 0; vertical-align: top;">Candidate:</td>
              <td class="term-val" width="60%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 13px; color: #FAF9F5; font-weight: 600; padding: 5px 0; vertical-align: top;">${escapeHtml(candidateName)}</td>
            </tr>
            <tr>
              <td class="term-label" width="40%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 5px 0; vertical-align: top;">Application ID:</td>
              <td class="term-val" width="60%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 13px; color: #38BDF8; font-weight: 600; padding: 5px 0; vertical-align: top; word-break: break-all;">${escapeHtml(applicationId)}</td>
            </tr>
            ${domain ? `<tr>
              <td class="term-label" width="40%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 5px 0; vertical-align: top;">Focus Domain:</td>
              <td class="term-val" width="60%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 13px; color: #FAF9F5; font-weight: 600; padding: 5px 0; vertical-align: top;">${escapeHtml(domain)}</td>
            </tr>` : ''}
            <tr>
              <td class="term-label" width="40%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 5px 0; vertical-align: top;">Current Stage:</td>
              <td class="term-val" width="60%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 13px; color: ${stageColor}; font-weight: 600; padding: 5px 0; vertical-align: top;">${escapeHtml(stageText)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
    <div style="height: 22px; line-height: 22px; font-size: 22px;">&nbsp;</div>
  `;
}

function buildNoteBlock(note) {
  const clean = String(note || '').trim();
  if (!clean) return '';
  return `
    <div style="background-color: #FEF2F2; border: 1px solid #FECACA; border-left: 3px solid #DC2626; border-radius: 10px; padding: 14px 16px; margin: 0 0 20px 0;">
      <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 10.5px; font-weight: 700; color: #B91C1C; text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 6px;">
        Evaluation Feedback
      </div>
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #450A0A; white-space: pre-line; word-break: break-word;">${escapeHtml(clean)}</div>
    </div>
  `;
}

function buildCheckStatusButton(applicationId) {
  const cleanId = String(applicationId || '').trim();
  const href = `https://apply.thecodelabs.org/status${cleanId ? `?id=${encodeURIComponent(cleanId)}` : ''}`;
  return `
      <div style="margin: 22px 0 8px 0; text-align: center;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 0 auto;">
          <tr>
            <td align="center" style="border-radius: 9999px; background-color: #141413;">
              <a href="${href}" target="_blank" class="cta-btn" style="font-family: 'Inter', sans-serif; font-size: 14px; font-weight: 600; color: #FAF9F5; background-color: #141413; padding: 12px 26px; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 9999px; text-decoration: none; display: inline-block;">
                Check Status &rarr;
              </a>
            </td>
          </tr>
        </table>
      </div>`;
}

function buildHiringEmailContent({
  type,
  candidateName,
  applicationId,
  domain,
  cohortName = 'CodeLABS',
  note = '',
  includeNote = false,
  interviewDate = '',
  interviewTime = '',
  interviewVenue = '',
  customMessage = ''
}) {
  const safeName = String(candidateName || 'Candidate').trim();
  const safeId = String(applicationId || '').trim();
  const safeDomain = String(domain || '').trim();
  const safeCohort = String(cohortName || 'CodeLABS').trim();

  if (type === 'shortlisted') {
    const subject = `Application Under Review - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 16px 0;">Thank you for applying to <strong>CodeLABS (${escapeHtml(safeCohort)})</strong>. This is a quick update to let you know that our <strong>Hiring Team</strong> has started processing and reviewing your application.</p>
        <p style="margin: 0 0 22px 0;">Your submission is currently being evaluated along with other applicants. Once the review is complete, we will share the outcome and any next steps with you via email.</p>
      </div>
      ${buildDocketCard({
        candidateName: safeName,
        applicationId: safeId,
        domain: safeDomain,
        stageText: 'Application Under Review',
        stageColor: '#FACC15',
        docketBadge: 'UNDER REVIEW',
        docketBadgeColor: '#FACC15'
      })}
      <p style="margin: 0 0 10px 0; font-family: 'Inter', sans-serif; font-size: 14.5px; color: #3C3A36; line-height: 1.65;">
        No action is needed from your end right now. Keep an eye on your inbox for further updates.
      </p>
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Application Under Review',
      preheader: `Our Hiring Team has started reviewing your CodeLABS (${safeCohort}) application.`,
      pillText: '• UNDER REVIEW',
      pillColor: '#FACC15',
      pillBg: 'rgba(250, 204, 21, 0.14)',
      pillBorder: 'rgba(250, 204, 21, 0.35)',
      eyebrowText: `CANDIDATE INTAKE • ${safeCohort}`,
      eyebrowColor: '#CA8A04',
      heroTitle: 'Your application is under review',
      bodyHtml,
      helperText: 'Questions about your application? Email us at'
    });
    return { subject, html };
  }

  if (type === 'shortlist_confirmed') {
    const subject = `Application Shortlisted - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 16px 0;">Congratulations! After reviewing your candidate submission, technical profile, and domain preferences, the CodeLABS Hiring Team is pleased to inform you that your application has been <strong>shortlisted</strong>.</p>
        <p style="margin: 0 0 16px 0;">As the next step of the selection process, you will be invited to attend a technical interview with our domain leads. Your exact interview date, time slot, and venue details will be shared in a separate follow-up email soon.</p>
        <p style="margin: 0 0 22px 0;">Your demonstrated interest in engineering excellence and problem-solving stood out among a competitive pool of applicants across JMIT Radaur.</p>
      </div>
      ${buildDocketCard({
        candidateName: safeName,
        applicationId: safeId,
        domain: safeDomain,
        stageText: 'Shortlisted • Round 2 Pending Schedule',
        stageColor: '#4ADE80',
        docketBadge: 'SHORTLISTED',
        docketBadgeColor: '#4ADE80'
      })}
      <p style="margin: 0 0 22px 0; font-family: 'Inter', sans-serif; font-size: 14.5px; color: #3C3A36; line-height: 1.65;">
        Keep an eye on your inbox for your interview schedule, and keep your GitHub repositories or live projects ready to discuss.
      </p>
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Application Shortlisted',
      preheader: `Congratulations! Your CodeLABS (${safeCohort}) application has been shortlisted.`,
      pillText: '• SHORTLISTED',
      pillColor: '#4ADE80',
      pillBg: 'rgba(34, 197, 94, 0.12)',
      pillBorder: 'rgba(74, 222, 128, 0.35)',
      eyebrowText: `CANDIDATE INTAKE • ${safeCohort}`,
      eyebrowColor: '#16A34A',
      heroTitle: "You've been shortlisted!",
      bodyHtml,
      helperText: 'Questions about your application? Email us at'
    });
    return { subject, html };
  }

  if (type === 'interview_invite') {
    const dateStr = String(interviewDate || '').trim() || 'To be announced';
    const timeStr = String(interviewTime || '').trim() || 'To be announced';
    const venueStr = String(interviewVenue || '').trim() || 'To be announced';
    const customMsg = String(customMessage || '').trim();
    const subject = `Interview Schedule Confirmed - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 16px 0;">Your technical interview for the <strong>${escapeHtml(safeCohort)}</strong> intake at CodeLABS has been scheduled. Please review your docket and interview details below carefully.</p>
      </div>
      ${buildDocketCard({
        candidateName: safeName,
        applicationId: safeId,
        domain: safeDomain,
        stageText: 'Round 2: Technical Interview',
        stageColor: '#38BDF8',
        docketBadge: 'CONFIRMED',
        docketBadgeColor: '#38BDF8'
      })}
      <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, Monaco, monospace; font-size: 10.5px; font-weight: 600; color: #85837A; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
        INTERVIEW SCHEDULE
      </div>
      <h2 style="margin: 0 0 12px 0; font-family: 'Newsreader', Georgia, serif; font-size: 22px; font-weight: 500; color: #141413; letter-spacing: -0.3px;">
        Your Interview Details
      </h2>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="dm-card-bar" style="background-color: #F4F2EB; background-image: linear-gradient(#F4F2EB, #F4F2EB); border: 1px solid #EAE7DC; border-radius: 12px; margin: 0 0 20px 0; overflow: hidden;">
        <tr>
          <td style="padding: 16px 20px;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td width="34%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 6px 0; vertical-align: top;">Date:</td>
                <td width="66%" style="font-family: 'Inter', sans-serif; font-size: 14px; color: #141413; font-weight: 600; padding: 6px 0; vertical-align: top;">${escapeHtml(dateStr)}</td>
              </tr>
              <tr>
                <td width="34%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 6px 0; vertical-align: top;">Time:</td>
                <td width="66%" style="font-family: 'Inter', sans-serif; font-size: 14px; color: #141413; font-weight: 600; padding: 6px 0; vertical-align: top;">${escapeHtml(timeStr)}</td>
              </tr>
              <tr>
                <td width="34%" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; color: #85837A; padding: 6px 0; vertical-align: top;">Venue:</td>
                <td width="66%" style="font-family: 'Inter', sans-serif; font-size: 14px; color: #141413; font-weight: 600; padding: 6px 0; vertical-align: top;">${escapeHtml(venueStr)}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
      ${customMsg ? `
        <div style="background-color: #EFF6FF; border: 1px solid #BFDBFE; border-left: 3px solid #2563EB; border-radius: 10px; padding: 14px 16px; margin: 0 0 20px 0;">
          <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 10.5px; font-weight: 700; color: #1D4ED8; text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 6px;">
            Important Note / Instructions
          </div>
          <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #1E3A8A; white-space: pre-line; word-break: break-word;">${linkifyEscapedText(customMsg)}</div>
        </div>
      ` : ''}
      ${safeId ? `
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="dm-card-bar" style="background-color: #F4F2EB; background-image: linear-gradient(#F4F2EB, #F4F2EB); border: 1px solid #EAE7DC; border-radius: 12px; margin: 0; overflow: hidden;">
          <tr>
            <td align="center" style="padding: 20px 18px;">
              <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 10.5px; font-weight: 700; color: #0284C7; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
                INTERVIEW CHECK-IN PASS
              </div>
              <div class="dm-body-ink" style="font-family: 'Inter', sans-serif; font-size: 13.5px; color: #2C2A26; margin: 0 0 14px 0; line-height: 1.5;">
                Present this QR code at the entry to mark your attendance.
              </div>
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #E2DFD5; border-radius: 10px; margin: 0 auto !important;">
                <tr>
                  <td align="center" style="padding: 12px;">
                    <img src="cid:interview-qr" alt="Attendance QR for ${escapeHtml(safeId)}" width="150" height="150" style="display: block; width: 150px; height: 150px; border: 0; outline: none;" />
                  </td>
                </tr>
              </table>
              <div class="dm-dark-ink" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; font-weight: 600; color: #141413; margin-top: 10px; letter-spacing: 0.3px;">
                ${escapeHtml(safeId)}
              </div>
            </td>
          </tr>
        </table>
        <div style="height: 20px; line-height: 20px; font-size: 20px;">&nbsp;</div>
      ` : ''}
      <p style="margin: 0 0 14px 0; font-family: 'Inter', sans-serif; font-size: 14.5px; color: #3C3A36; line-height: 1.65;">
        Please arrive at least 10 minutes early and be prepared to discuss your projects, GitHub repositories, problem-solving approach, and domain interests.
      </p>
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Interview Details Confirmed',
      preheader: `Your CodeLABS (${safeCohort}) technical interview is scheduled: ${dateStr} at ${timeStr}.`,
      pillText: 'ROUND 2 • INTERVIEW',
      pillColor: '#38BDF8',
      pillBg: 'rgba(56, 189, 248, 0.14)',
      pillBorder: 'rgba(56, 189, 248, 0.35)',
      eyebrowText: `TECHNICAL INTERVIEW • ${safeCohort}`,
      eyebrowColor: '#0284C7',
      heroTitle: 'Your interview is scheduled!',
      bodyHtml,
      helperText: 'Questions about your interview? Email us at'
    });
    return { subject, html };
  }

  if (type === 'interview_qr_pass') {
    const dateStr = String(interviewDate || '').trim();
    const timeStr = String(interviewTime || '').trim();
    const venueStr = String(interviewVenue || '').trim();
    const customMsg = String(customMessage || '').trim();
    const scheduleParts = [dateStr, timeStr, venueStr].filter(Boolean);
    const subject = `Your Interview Check-In QR Pass - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 18px 0;">Following up on your scheduled technical interview for <strong>CodeLABS (${escapeHtml(safeCohort)})</strong>, here is your personal <strong>QR Check-In Pass</strong> for quick verification and token assignment at the venue.</p>
      </div>
      ${buildDocketCard({
        candidateName: safeName,
        applicationId: safeId,
        domain: safeDomain,
        stageText: 'Round 2: QR Check-In Pass',
        stageColor: '#38BDF8',
        docketBadge: 'ENTRY PASS',
        docketBadgeColor: '#38BDF8'
      })}
      ${safeId ? `
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="dm-card-bar" style="background-color: #F4F2EB; background-image: linear-gradient(#F4F2EB, #F4F2EB); border: 1px solid #EAE7DC; border-radius: 12px; margin: 0 0 18px 0; overflow: hidden;">
          <tr>
            <td align="center" style="padding: 20px 18px;">
              <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 10.5px; font-weight: 700; color: #0284C7; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
                INTERVIEW CHECK-IN PASS
              </div>
              <div class="dm-body-ink" style="font-family: 'Inter', sans-serif; font-size: 13.5px; color: #2C2A26; margin: 0 0 14px 0; line-height: 1.5;">
                Keep this QR code handy and present it at the check-in desk on arrival.
              </div>
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #E2DFD5; border-radius: 10px; margin: 0 auto !important;">
                <tr>
                  <td align="center" style="padding: 12px;">
                    <img src="cid:interview-qr" alt="Attendance QR for ${escapeHtml(safeId)}" width="150" height="150" style="display: block; width: 150px; height: 150px; border: 0; outline: none;" />
                  </td>
                </tr>
              </table>
              <div class="dm-dark-ink" style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 12px; font-weight: 600; color: #141413; margin-top: 10px; letter-spacing: 0.3px;">
                ${escapeHtml(safeId)}
              </div>
            </td>
          </tr>
        </table>
        <div style="height: 20px; line-height: 20px; font-size: 20px;">&nbsp;</div>
      ` : ''}
      ${scheduleParts.length > 0 ? `
        <p style="margin: 0 0 14px 0; font-family: 'Inter', sans-serif; font-size: 13.5px; color: #4A4843; line-height: 1.55;">
          <strong>Slot Reminder:</strong> ${escapeHtml(scheduleParts.join(' • '))}
        </p>
      ` : ''}
      ${customMsg ? `
        <div style="background-color: #EFF6FF; border: 1px solid #BFDBFE; border-left: 3px solid #2563EB; border-radius: 10px; padding: 14px 16px; margin: 0 0 18px 0;">
          <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 10.5px; font-weight: 700; color: #1D4ED8; text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 6px;">
            Note
          </div>
          <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #1E3A8A; white-space: pre-line; word-break: break-word;">${linkifyEscapedText(customMsg)}</div>
        </div>
      ` : ''}
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Interview Check-In QR Pass',
      preheader: `Your CodeLABS (${safeCohort}) interview QR check-in pass is ready.`,
      pillText: '• ENTRY PASS',
      pillColor: '#38BDF8',
      pillBg: 'rgba(56, 189, 248, 0.14)',
      pillBorder: 'rgba(56, 189, 248, 0.35)',
      eyebrowText: `INTERVIEW CHECK-IN • ${safeCohort}`,
      eyebrowColor: '#0284C7',
      heroTitle: 'Your interview check-in pass',
      bodyHtml,
      helperText: 'Questions about your interview? Email us at'
    });
    return { subject, html };
  }

  if (type === 'whatsapp_invite') {
    const customMsg = String(customMessage || '').trim();
    const waUrlMatch = customMsg.match(/https?:\/\/(?:chat\.whatsapp\.com|wa\.me)\/[^\s<>"')]+/i);
    const waUrl = waUrlMatch ? waUrlMatch[0] : '';
    const subject = `Action Required: Join the Interview WhatsApp Group - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 20px 0;">Please join our official <strong>${escapeHtml(safeCohort)}</strong> shortlisted candidates WhatsApp group for immediate announcements, slot timings, and interview coordination.</p>
      </div>
      <div style="background-color: #ECFDF5; border: 1px solid #A7F3D0; border-left: 3px solid #10B981; border-radius: 12px; padding: 18px 18px; margin: 0 0 22px 0;">
        <div style="font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace; font-size: 10.5px; font-weight: 700; color: #047857; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;">
          OFFICIAL WHATSAPP GROUP
        </div>
        ${customMsg ? `
          <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14.5px; line-height: 1.6; color: #064E3B; white-space: pre-line; word-break: break-word; margin-bottom: ${waUrl ? '16px' : '0'};">${linkifyEscapedText(customMsg)}</div>
        ` : ''}
        ${waUrl ? `
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin: 0 auto;">
            <tr>
              <td align="center" style="border-radius: 9999px; background-color: #16A34A;">
                <a href="${escapeHtml(waUrl)}" target="_blank" class="cta-btn" style="font-family: 'Inter', sans-serif; font-size: 14px; font-weight: 600; color: #FFFFFF; background-color: #16A34A; padding: 12px 26px; border-radius: 9999px; text-decoration: none; display: inline-block;">
                  Join WhatsApp Group &rarr;
                </a>
              </td>
            </tr>
          </table>
        ` : ''}
      </div>
      <p style="margin: 0 0 12px 0; font-family: 'Inter', sans-serif; font-size: 14px; color: #4A4843; line-height: 1.6;">
        Your interview QR check-in pass will be shared separately closer to the interview date.${safeId ? ` Reference ID: <span style="font-family: 'JetBrains Mono', monospace; font-size: 12.5px; color: #141413;">${escapeHtml(safeId)}</span>` : ''}
      </p>
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Join Interview WhatsApp Group',
      preheader: `Join the official WhatsApp group for immediate CodeLABS (${safeCohort}) interview updates.`,
      pillText: '• WHATSAPP UPDATES',
      pillColor: '#4ADE80',
      pillBg: 'rgba(34, 197, 94, 0.12)',
      pillBorder: 'rgba(74, 222, 128, 0.35)',
      eyebrowText: `CANDIDATE UPDATES • ${safeCohort}`,
      eyebrowColor: '#16A34A',
      heroTitle: 'Join the interview updates group',
      bodyHtml,
      helperText: 'Questions about your interview? Email us at'
    });
    return { subject, html };
  }

  if (type === 'selected') {
    const subject = `Congratulations! You've been Selected - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 16px 0;">Congratulations! After a thorough review of your candidate submission, technical profile, and performance in the interview, the CodeLABS Hiring Team is pleased to inform you that you have been <strong>selected</strong> for the <strong>${escapeHtml(safeCohort)}</strong> cohort.</p>
        <p style="margin: 0 0 16px 0;">Your demonstrated interest in engineering excellence and problem-solving stood out among a highly competitive pool of applicants across JMIT Radaur.</p>
        <p style="margin: 0 0 22px 0;">Welcome aboard! We look forward to building and learning with you this season.</p>
      </div>
      ${buildDocketCard({
        candidateName: safeName,
        applicationId: safeId,
        domain: safeDomain,
        stageText: 'Selected',
        stageColor: '#4ADE80',
        docketBadge: 'SELECTED',
        docketBadgeColor: '#4ADE80'
      })}
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Application Selected',
      preheader: `Congratulations! You have been selected for the CodeLABS (${safeCohort}) cohort.`,
      pillText: '• SELECTED',
      pillColor: '#4ADE80',
      pillBg: 'rgba(34, 197, 94, 0.12)',
      pillBorder: 'rgba(74, 222, 128, 0.35)',
      eyebrowText: `CANDIDATE INTAKE • FINAL RESULT`,
      eyebrowColor: '#16A34A',
      heroTitle: "You've been selected!",
      bodyHtml,
      helperText: 'Questions about onboarding? Email us at'
    });
    return { subject, html };
  }

  if (type === 'not_shortlisted') {
    const subject = `Application Update - CodeLABS (${safeCohort})`;
    const bodyHtml = `
      <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
        <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
        <p style="margin: 0 0 16px 0;">Thank you for taking the time to apply for the <strong>${escapeHtml(safeCohort)}</strong> intake at CodeLABS JMIT.</p>
        <p style="margin: 0 0 16px 0;">After careful review of all applications received in this cycle, we regret to inform you that your application was <strong>not shortlisted</strong> for the interview round.</p>
        <p style="margin: 0 0 22px 0;">This decision reflects the limited number of seats available this season rather than your potential as a builder. We strongly encourage you to keep building projects and apply again in future intakes.</p>
      </div>
      ${buildDocketCard({
        candidateName: safeName,
        applicationId: safeId,
        domain: safeDomain,
        stageText: 'Not Shortlisted',
        stageColor: '#F87171',
        docketBadge: 'NOT SHORTLISTED',
        docketBadgeColor: '#F87171'
      })}
      ${includeNote ? buildNoteBlock(note) : ''}
      ${buildCheckStatusButton(safeId)}
    `;
    const html = buildModernEmailShell({
      title: 'Application Update',
      preheader: `Update regarding your CodeLABS (${safeCohort}) application.`,
      pillText: '• NOT SHORTLISTED',
      pillColor: '#F87171',
      pillBg: 'rgba(239, 68, 68, 0.14)',
      pillBorder: 'rgba(248, 113, 113, 0.35)',
      eyebrowText: `CANDIDATE INTAKE • ${safeCohort}`,
      eyebrowColor: '#DC2626',
      heroTitle: 'Application Update',
      bodyHtml,
      helperText: 'Have any questions? Reach us at'
    });
    return { subject, html };
  }

  // Default: 'not_selected' (Interview Rejected)
  const subject = `Interview Outcome - CodeLABS (${safeCohort})`;
  const bodyHtml = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.65; color: #2C2A26;">
      <p style="margin: 0 0 16px 0;">Dear <strong>${escapeHtml(safeName)}</strong>,</p>
      <p style="margin: 0 0 16px 0;">Thank you for attending the technical interview and sharing your journey with us for the <strong>${escapeHtml(safeCohort)}</strong> intake at CodeLABS JMIT.</p>
      <p style="margin: 0 0 16px 0;">After evaluating all interview rounds, we regret to inform you that we are unable to move forward with your selection for this cohort.</p>
      <p style="margin: 0 0 22px 0;">We genuinely appreciate the effort you put into the process and encourage you to stay connected with our open workshops, hackathons, and upcoming recruitment cycles.</p>
    </div>
    ${buildDocketCard({
      candidateName: safeName,
      applicationId: safeId,
      domain: safeDomain,
      stageText: 'Not Selected',
      stageColor: '#F87171',
      docketBadge: 'REJECTED',
      docketBadgeColor: '#F87171'
    })}
    ${includeNote ? buildNoteBlock(note) : ''}
    ${buildCheckStatusButton(safeId)}
  `;
  const html = buildModernEmailShell({
    title: 'Interview Update',
    preheader: `Update regarding your CodeLABS (${safeCohort}) technical interview.`,
    pillText: '• NOT SELECTED',
    pillColor: '#F87171',
    pillBg: 'rgba(239, 68, 68, 0.14)',
    pillBorder: 'rgba(248, 113, 113, 0.35)',
    eyebrowText: `INTERVIEW OUTCOME • ${safeCohort}`,
    eyebrowColor: '#DC2626',
    heroTitle: 'Interview Update',
    bodyHtml,
    helperText: 'Have any questions? Reach us at'
  });
  return { subject, html };
}

function getResendConfig() {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  const fromEmail =
    String(process.env.RESEND_FROM_EMAIL || '').trim().replace(/^["']|["']$/g, '') ||
    'CodeLABS Hiring <hiring@thecodelabs.org>';
  const ccEmail = String(process.env.RESEND_CC_EMAIL || '').trim().replace(/^["']|["']$/g, '');
  const replyTo = String(process.env.RESEND_REPLY_TO || '').trim().replace(/^["']|["']$/g, '');
  return { apiKey, fromEmail, ccEmail, replyTo };
}

async function buildInterviewQrAttachment(applicationId) {
  const cleanId = String(applicationId || '').trim();
  if (!cleanId) return null;
  const pngBuffer = await QRCode.toBuffer(cleanId, {
    width: 280,
    margin: 1,
    color: { dark: '#141413', light: '#ffffff' }
  });
  return {
    filename: 'interview-qr.png',
    content: pngBuffer.toString('base64'),
    content_id: 'interview-qr'
  };
}

async function sendHiringEmail({
  to,
  type,
  candidateName,
  applicationId,
  domain,
  cohortName,
  note,
  includeNote = false,
  interviewDate,
  interviewTime,
  interviewVenue,
  customMessage
}) {
  const { apiKey, fromEmail, ccEmail, replyTo } = getResendConfig();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured in environment variables.');
  }

  const cleanTo = String(to || '').trim();
  if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    throw new Error(`Invalid or missing candidate email address (${cleanTo || 'empty'}).`);
  }

  const { subject, html } = buildHiringEmailContent({
    type,
    candidateName,
    applicationId,
    domain,
    cohortName,
    note,
    includeNote,
    interviewDate,
    interviewTime,
    interviewVenue,
    customMessage
  });

  const payload = {
    from: fromEmail,
    to: [cleanTo],
    subject,
    html
  };
  if ((type === 'interview_invite' || type === 'interview_qr_pass') && applicationId) {
    const qrAttachment = await buildInterviewQrAttachment(applicationId);
    if (qrAttachment) payload.attachments = [qrAttachment];
  }
  if (ccEmail) payload.cc = [ccEmail];
  if (replyTo) payload.reply_to = replyTo;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || `Resend API error (${response.status})`);
  }

  return {
    id: data.id || '',
    to: cleanTo,
    type,
    subject
  };
}

async function sendHiringEmailBatch(items = []) {
  const { apiKey, fromEmail, ccEmail, replyTo } = getResendConfig();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured in environment variables.');
  }

  const validItems = [];
  const invalidResults = [];

  for (const item of items) {
    const cleanTo = String(item.to || '').trim();
    if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
      invalidResults.push({
        submissionId: item.submissionId,
        ok: false,
        error: `Invalid or missing candidate email (${cleanTo || 'empty'}).`
      });
      continue;
    }

    const { subject, html } = buildHiringEmailContent(item);
    const payload = {
      from: fromEmail,
      to: [cleanTo],
      subject,
      html
    };
    if ((item.type === 'interview_invite' || item.type === 'interview_qr_pass') && item.applicationId) {
      const qrAttachment = await buildInterviewQrAttachment(item.applicationId);
      if (qrAttachment) payload.attachments = [qrAttachment];
    }
    if (ccEmail) payload.cc = [ccEmail];
    if (replyTo) payload.reply_to = replyTo;

    validItems.push({ item, cleanTo, subject, payload });
  }

  if (validItems.length === 1) {
    const single = validItems[0];
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(single.payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.error?.message || `Resend API error (${response.status})`);
    }
    return [
      ...invalidResults,
      {
        submissionId: single.item.submissionId,
        ok: true,
        id: data.id || '',
        to: single.cleanTo,
        type: single.item.type,
        subject: single.subject,
        includeNote: Boolean(single.item.includeNote)
      }
    ];
  }

  const sentResults = [];
  for (let i = 0; i < validItems.length; i += 100) {
    const chunk = validItems.slice(i, i + 100);
    const response = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(chunk.map((c) => c.payload))
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.error?.message || `Resend Batch API error (${response.status})`);
    }
    const batchIds = Array.isArray(data.data) ? data.data : [];
    chunk.forEach((entry, idx) => {
      sentResults.push({
        submissionId: entry.item.submissionId,
        ok: true,
        id: (batchIds[idx] && batchIds[idx].id) || '',
        to: entry.cleanTo,
        type: entry.item.type,
        subject: entry.subject,
        includeNote: Boolean(entry.item.includeNote)
      });
    });
  }

  return [...invalidResults, ...sentResults];
}

module.exports = {
  sendHiringEmail,
  sendHiringEmailBatch,
  buildHiringEmailContent,
  getResendConfig
};
