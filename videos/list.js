/* ==========================================================================
   THE VIDEO LIST. The autopilot adds each new video of the channel at the
   top by itself, twice a day (scripts/autopilot/videos.py, since 24 Dec
   2026). You only edit this file to change a title or a room.
   Save at:  /videos/list.js

   The home page shows the top three videos in this list; the /videos/
   page shows the top three, then all of them, room by room. Nothing else
   needs changing.

   HOW TO ADD A VIDEO
   1. On YouTube, open the video: Share → Copy link.
   2. Add a new line at the TOP of the list below: the link, then a | ,
      then the video's title, then another | and its room. For example:
        https://youtu.be/AbCdEfGhIjK | Is gold halal? | save
      The four rooms: riba (loans), save (FD, NPS, gold), invest (stocks,
      funds), zakat. No room written? It shows under "More videos".
   3. Save and push. That's all.

   RULES
   - One video per line, newest at the top.
   - Keep the two ` marks (one after "=", one at the very end). Everything
     between them is the list.
   - A Short: paste its youtube.com/shorts/... link and it gets a small
     "Short" label.
   - A line that starts with # is a note and is skipped — handy to hide a
     video for a while without deleting it.
   - Don't use the ` character inside a title.
   ========================================================================== */

window.PV_VIDEOS = `
https://youtu.be/6R83U_BV1gc | Stock Market Halal or Haram? Investing, Intraday, F&O | invest
https://www.youtube.com/shorts/wqVoBGKqaUA | Zerodha Free Me Service Deta Hai, Fir Kamata Kaise Hai? Halal Angle | invest
https://youtu.be/NG-s6Pq06G4 | SIP in Halal Mutual Fund's: Beginners Guide | invest
https://youtu.be/sU3Fn0Trc_M | Gold Kharidne Ke 8 Ways, Ranked: Halal Se HARAM | save
https://www.youtube.com/shorts/aMlZihIPPtQ | Muslim Students: Your Halal Investing Guide for life | invest
https://www.youtube.com/shorts/uCr86FTT1M0 | Post Office Schemes Halal or Haram? | save
https://www.youtube.com/shorts/CtHuvaZdYRs | Pakistan khatam ho gya lekin interest khatam nhi ho paya! | riba
https://www.youtube.com/shorts/PUUAGU96JsQ | Banking Islam ne di, FD me paisa kyun? | save
https://www.youtube.com/shorts/Xf6cC5_eb9s | Halal investing me returns kam milte hai? Nifty Shariah vs Nifty 50 | invest
https://www.youtube.com/shorts/yeVK3mEt4-4 | First salary ka kya karein? 3 steps (halal) | save
https://www.youtube.com/shorts/fNwefBr3kcA | Dhanteras pe gold lene se pehle ye dekh lo! | save
https://www.youtube.com/shorts/jwVKARVdacI | Halal investors will survive the AI bubble? | invest
https://www.youtube.com/shorts/C6ozSMDB9bw | Muslim investing is very big market now! | invest
https://youtu.be/slddWZuMqew | One Number Can Make a Halal Stock Haram | invest
https://www.youtube.com/shorts/LIMUJcDTdu4 | FD & RD: halal or not? What every Muslim must know | save
https://www.youtube.com/shorts/pwPK3-5w0fo | Invested in haram stocks? Do this! | invest
https://www.youtube.com/shorts/dk3aXayWY9Y | Kya Muslim NPS me invest kar sakte hai? Is it halal? | save
https://www.youtube.com/shorts/fFQd_-wK3wQ | Only 13 Nifty 50 stocks are halal? | invest
https://www.youtube.com/shorts/Nm3-cBL3fys | Is Sensex halal or not? | invest
https://www.youtube.com/shorts/IH1sXYOKS4Y | Muslims ne banaya tha duniya ka pehla bank — bina riba ke | riba
https://www.youtube.com/shorts/Ztg7n6PiMVU | Zakat calculation step by step: a real-life example (Ep. 11) | zakat
https://www.youtube.com/shorts/8DZ7CwPyEYc | Haram income ka kya karein? Paisa kaise purify karein? (Ep. 10) | zakat
https://www.youtube.com/shorts/yoRBfQ2IctQ | Zakat ul Fitr vs Zakat al-Maal: kya farq hai? (Ep. 9) | zakat
https://www.youtube.com/shorts/f72zpePZHIM | Loan minus karein ya nahi? Zakat on debt and liabilities (Ep. 8) | zakat
https://www.youtube.com/shorts/1WtWoiUAw4I | Mutual fund, PF aur NPS pe Zakat kaise nikalein? (Ep. 7) | zakat
https://www.youtube.com/shorts/aQYJ5IN-C_w | Stock market pe Zakat kaise de? Portfolio calculation simplified (Ep. 6) | zakat
https://www.youtube.com/shorts/oXQWauYwzqw | Business pe Zakat: stock, cash aur assets ka calculation (Ep. 5) | zakat
https://www.youtube.com/shorts/aajtkzT29Fo | Real estate pe Zakat: plot, ghar aur rent ka calculation (Ep. 4) | zakat
https://www.youtube.com/shorts/nYe6bu2rPmE | Zakat basics: sab kuch jo aapko jan'na chahiye | zakat
https://www.youtube.com/watch?v=EO-RzRqjx-0 | Halal (ethical) investing kya hai? Simple guide for Muslims and beginners | invest
`;
