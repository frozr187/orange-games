# Orange Games

Small New Year HTML5 games (static, no build step) used as Telegram Games by a family chat bot.
Each game reads `?n=<nonce>&b=<bot>` from the URL and, at game over, offers a `t.me/<bot>?start=g<nonce>_<score>` link so the bot can record the score.
