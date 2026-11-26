// Library rules: change a number here and the whole system follows
module.exports = {
  MAX_ACTIVE_LOANS: 3,   // books a member can hold at once
  LOAN_DAYS: 14,         // loan length
  RENEW_DAYS: 7,         // extra days when renewing
  FINE_PER_DAY: 0.5,     // fine per overdue day
};
