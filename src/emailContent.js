function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2)}`;
}

export function remainder(installment) {
  return (
    Math.max(0, (installment.expectedPrincipal || 0) - (installment.paidPrincipal || 0)) +
    Math.max(0, (installment.expectedInterest || 0) - (installment.paidInterest || 0))
  );
}

export function confirmationSubject({ ownerName, loan }) {
  const amount = formatRupees(loan.principal);
  return loan.direction === "LENT"
    ? `You took ${amount} from ${ownerName}`
    : `${ownerName} took ${amount} from you`;
}

export function buildEmail({ person, installment, dueKey }) {
  const amount = installment.expectedPrincipal + installment.expectedInterest;
  const left = remainder(installment);
  return {
    subject: `EMI reminder: payment due on ${dueKey}`,
    text: [
      `Hello ${person.name},`,
      "",
      `This is a reminder that an installment is due on ${dueKey}.`,
      `Amount due: ${formatRupees(left > 0 ? left : amount)}.`,
      "",
      "Please arrange payment if you have not already paid.",
      "",
      "— Sent via Hisab EMI reminders",
    ].join("\n"),
  };
}
