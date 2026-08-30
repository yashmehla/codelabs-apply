const securityGuard = (req, res, next) => {
  const { website_hp_check, form_start_time } = req.body;

  // 1. Bot Honeypot check (Invisible to humans, filled by automated scripts)
  if (website_hp_check && website_hp_check.trim() !== '') {
    console.warn('[Bot Blocked] Honeypot field was filled by automated bot.');
    // Silent success response so bot doesn't retry with another method
    return res.status(200).json({
      success: true,
      message: 'Application received.',
      referenceId: 'CL-2026-SPAM'
    });
  }

  // 2. Human Timing Guard (Forms submitted in under 3.5 seconds are bots)
  if (form_start_time) {
    const elapsed = Date.now() - parseInt(form_start_time, 10);
    if (elapsed < 3500) {
      console.warn(`[Bot Blocked] Form submitted too quickly (${elapsed}ms). Likely bot.`);
      return res.status(400).json({
        success: false,
        message: 'Submission completed too fast. Please take your time to review your application.'
      });
    }
  }

  next();
};

module.exports = securityGuard;
