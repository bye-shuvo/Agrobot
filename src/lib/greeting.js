const greetingPattern = /^(hi|hello|হাই)[!?.\s]*$/i;

export const getGreetingResponse = (text) =>
  greetingPattern.test(text.trim())
    ? /হাই/.test(text)
      ? "হ্যালো! 👋 আমি কৃষি পরামর্শ ও কৃষি-সম্পর্কিত ছবি বিশ্লেষণে সাহায্য করি। আপনি কী চাষ করছেন?"
      : "Hello! 👋 I help farmers with practical crop advice and analysis of agriculture-related photos. What are you growing?"
    : null;
