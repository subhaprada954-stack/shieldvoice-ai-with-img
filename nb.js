/* Multinomial Naive Bayes (Laplace smoothing) used for message classification.
   Trained in the browser at page load from the labeled messages below.
   Add more examples to improve accuracy. */
const SPAM_DATA=[
"Congratulations! You have won a lottery prize of 5000000. Claim now by sending the processing fee",
"URGENT: your bank account is blocked. Share the OTP to verify KYC immediately",
"Your account will be suspended within 24 hours. Click the link to update your details",
"Dear customer, your debit card is blocked. Update PAN card at http://bank-verify.xyz",
"You are selected for a free iPhone. Pay delivery charges to receive your gift",
"Earn 5000 daily working from home. No experience needed. Send registration fee",
"Invest in bitcoin and double your money in 7 days guaranteed profit",
"Your parcel is held by customs. Pay the clearance fee now or face legal action",
"Police case registered against your number. Call immediately to avoid arrest",
"Share your OTP to receive your cashback reward of 2000 rupees",
"Last chance! Your KYC expires today. Update now to avoid account closure",
"Winner! You have been chosen for a free gift card. Click here to claim",
"Congratulations your number won a prize in our lucky draw. Send your bank details",
"Loan approved instantly with no documents. Pay processing fee to receive funds",
"Your electricity will be disconnected tonight. Call this number and pay the bill now",
"Verify your account now to avoid suspension http://secure-login-update.top",
"Part time job offer. Earn money online by liking videos. Join our telegram group",
"Dear user your SIM will be blocked in 2 hours. Complete verification immediately",
"You received a refund of 8500. Enter your card number and CVV to accept it",
"Act now! Limited offer. Send money to claim your inheritance from overseas relative",
"Your Aadhaar is linked to illegal activity. Send OTP to the officer to resolve the case",
"Free recharge offer! Click the link and enter your PIN to get 500 rupees"];
const HAM_DATA=[
"Hi, are we still meeting for lunch at 1 pm tomorrow?",
"Your order has been shipped and will arrive on Friday",
"Thanks for your help with the project, I really appreciate it",
"Happy birthday! Hope you have a wonderful day with family",
"Can you send me the notes from yesterday's class?",
"Reminder: your dentist appointment is on Monday at 10 am",
"Dinner is ready, come home when you can",
"The meeting has been moved to 3 pm in the conference room",
"I will call you after work, are you free around six?",
"Please find the report attached, let me know if you have questions",
"Your electricity bill for this month has been paid successfully, thank you",
"Mom said she will pick up the kids from school today",
"Great game last night! Let's play again this weekend",
"Your package was delivered to the front desk",
"Don't forget to bring your laptop to the workshop tomorrow",
"Happy to help. Let me know what time works for you",
"The bus is running ten minutes late, see you soon",
"Can we reschedule our call to Thursday afternoon?",
"Your OTP for logging in is 482913. Do not share it with anyone. It was requested by you",
"I just reached the station, where are you standing?",
"Thanks for the transfer, I received the money for the rent",
"Class assignment is due on Friday, submit it on the portal"];
class NaiveBayes{
  constructor(){this.c={spam:{},ham:{}};this.n={spam:0,ham:0};this.tot={spam:0,ham:0};this.V=new Set()}
  tok(t){return(t.toLowerCase().replace(/https?:\/\/\S+/g,' urltoken ').replace(/\d+/g,' numtoken ').match(/[a-z']+/g)||[]).filter(w=>w.length>1)}
  train(t,l){this.n[l]++;this.tok(t).forEach(w=>{this.c[l][w]=(this.c[l][w]||0)+1;this.tot[l]++;this.V.add(w)})}
  /* returns P(spam | text) between 0 and 1 */
  prob(t){const N=this.n.spam+this.n.ham,v=this.V.size;let ls=Math.log(this.n.spam/N),lh=Math.log(this.n.ham/N);
    this.tok(t).forEach(w=>{if(!this.V.has(w))return;
      ls+=Math.log(((this.c.spam[w]||0)+1)/(this.tot.spam+v));
      lh+=Math.log(((this.c.ham[w]||0)+1)/(this.tot.ham+v))});
    const m=Math.max(ls,lh),a=Math.exp(ls-m),b=Math.exp(lh-m);return a/(a+b)}
}
const NB=new NaiveBayes();
SPAM_DATA.forEach(t=>NB.train(t,'spam'));HAM_DATA.forEach(t=>NB.train(t,'ham'));