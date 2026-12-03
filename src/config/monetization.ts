/**
 * Owner Monetization & Payout Configuration
 * Update these fields with your real PayPal.me, Payhip/Gumroad links,
 * crypto wallet addresses, WhatsApp number, and optional Google AdSense ID.
 */
export interface MonetizationConfig {
  brandName: string;
  brandNameAr: string;
  proPriceUsd: number;
  proComparePriceUsd: number;
  coachPriceUsd: number;
  coachComparePriceUsd: number;
  paypalProUrl: string;
  paypalCoachUrl: string;
  digitalStoreProUrl: string;
  digitalStoreCoachUrl: string;
  cryptoWallets: {
    usdtTrc20: string;
    usdtBep20: string;
    ton: string;
    btc: string;
  };
  salesWhatsapp: string;
  localTransferHintAr: string;
  localTransferHintEn: string;
  adsenseClientId: string;
}

export const MONETIZATION: MonetizationConfig = {
  brandName: 'SeeraScan',
  brandNameAr: 'سيرة سكان',
  proPriceUsd: 9,
  proComparePriceUsd: 24,
  coachPriceUsd: 29,
  coachComparePriceUsd: 79,
  paypalProUrl: 'https://paypal.me/YOUR_USERNAME/9',
  paypalCoachUrl: 'https://paypal.me/YOUR_USERNAME/29',
  digitalStoreProUrl: 'https://payhip.com/',
  digitalStoreCoachUrl: 'https://payhip.com/',
  cryptoWallets: {
    usdtTrc20: 'SET_YOUR_USDT_TRC20_ADDRESS_IN_CONFIG',
    usdtBep20: 'SET_YOUR_USDT_BEP20_ADDRESS_IN_CONFIG',
    ton: 'SET_YOUR_TON_ADDRESS_IN_CONFIG',
    btc: '',
  },
  salesWhatsapp: '962700000000',
  localTransferHintAr:
    'تحويل محلي فوري (CliQ / زين كاش / InstaPay / فودافون كاش / تحويل بنكي) — تواصل عبر واتساب لاستلام بيانات التحويل ومفتاح التفعيل.',
  localTransferHintEn:
    'Instant local transfer (CliQ / ZainCash / InstaPay / Vodafone Cash / Bank) — message on WhatsApp to receive payment details and your license key.',
  adsenseClientId: '',
};

export function isPlaceholderValue(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes('YOUR_USERNAME') ||
    trimmed.includes('SET_YOUR_') ||
    trimmed === '962700000000' ||
    trimmed === 'https://payhip.com/'
  );
}
