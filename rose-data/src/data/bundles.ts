export type NetworkId = "MTN" | "Telecel" | "AT";

export interface DataBundle {
  id: string;
  network: NetworkId;
  volume: string;
  priceGhs: number;
  validity: string;
  tagline: string;
  popular?: boolean;
}

export type OrderStep = "placed" | "confirmed" | "dispatched" | "delivered";

export interface OrderRecord {
  trackingCode: string;
  network: NetworkId;
  bundleVolume: string;
  priceGhs: number;
  phoneNumber: string;
  paymentMethod: "MoMo" | "Paystack";
  status: OrderStep;
  createdAt: string;
  estimatedDelivery: string;
}

export const NETWORK_META: Record<
  NetworkId,
  {
    label: string;
    fullName: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    accentDot: string;
  }
> = {
  MTN: {
    label: "MTN",
    fullName: "MTN Ghana",
    badgeBg: "bg-[#FFF5DF]",
    badgeText: "text-[#8A5A00]",
    badgeBorder: "border-[#F5DFA8]",
    accentDot: "bg-[#E6A100]",
  },
  Telecel: {
    label: "Telecel",
    fullName: "Telecel Ghana",
    badgeBg: "bg-[#FDEBF0]",
    badgeText: "text-[#B82852]",
    badgeBorder: "border-[#F7C6D5]",
    accentDot: "bg-[#D64572]",
  },
  AT: {
    label: "AT",
    fullName: "AT Ghana",
    badgeBg: "bg-[#F3EEFB]",
    badgeText: "text-[#61398F]",
    badgeBorder: "border-[#DFCEF5]",
    accentDot: "bg-[#804FC0]",
  },
};

export const DATA_BUNDLES: DataBundle[] = [
  {
    id: "mtn-1gb",
    network: "MTN",
    volume: "1 GB",
    priceGhs: 6.0,
    validity: "Non-Expiry",
    tagline: "Light browsing, WhatsApp & daily essentials",
  },
  {
    id: "mtn-3gb",
    network: "MTN",
    volume: "3 GB",
    priceGhs: 16.5,
    validity: "Non-Expiry",
    tagline: "Smooth social feeds, music & video calls",
  },
  {
    id: "mtn-5gb",
    network: "MTN",
    volume: "5 GB",
    priceGhs: 25.0,
    validity: "Non-Expiry",
    tagline: "Our best-selling everyday MTN data pack",
    popular: true,
  },
  {
    id: "mtn-10gb",
    network: "MTN",
    volume: "10 GB",
    priceGhs: 46.0,
    validity: "Non-Expiry",
    tagline: "Heavy streaming, remote work & cloud sync",
  },
  {
    id: "telecel-2gb",
    network: "Telecel",
    volume: "2 GB",
    priceGhs: 11.0,
    validity: "30 Days",
    tagline: "Reliable everyday browsing on Telecel",
  },
  {
    id: "telecel-5gb",
    network: "Telecel",
    volume: "5 GB",
    priceGhs: 24.0,
    validity: "30 Days",
    tagline: "High-speed reels, FaceTime & downloads",
    popular: true,
  },
  {
    id: "telecel-12gb",
    network: "Telecel",
    volume: "12 GB",
    priceGhs: 52.0,
    validity: "30 Days",
    tagline: "Extended monthly data for creators & study",
  },
  {
    id: "at-2gb",
    network: "AT",
    volume: "2 GB",
    priceGhs: 9.5,
    validity: "Non-Expiry",
    tagline: "Crisp value pack with zero expiry pressure",
  },
  {
    id: "at-5gb",
    network: "AT",
    volume: "5 GB",
    priceGhs: 21.0,
    validity: "Non-Expiry",
    tagline: "Effortless streaming & weekend bingeing",
    popular: true,
  },
  {
    id: "at-15gb",
    network: "AT",
    volume: "15 GB",
    priceGhs: 56.0,
    validity: "Non-Expiry",
    tagline: "Generous high-capacity bundle for power users",
  },
];

export const INITIAL_ORDERS: Record<string, OrderRecord> = {
  "RD-1049": {
    trackingCode: "RD-1049",
    network: "MTN",
    bundleVolume: "5 GB",
    priceGhs: 25.0,
    phoneNumber: "0248192045",
    paymentMethod: "MoMo",
    status: "delivered",
    createdAt: "Today, 14:22 GMT",
    estimatedDelivery: "Delivered in 48 seconds",
  },
  "RD-2084": {
    trackingCode: "RD-2084",
    network: "Telecel",
    bundleVolume: "12 GB",
    priceGhs: 52.0,
    phoneNumber: "0503948120",
    paymentMethod: "Paystack",
    status: "dispatched",
    createdAt: "Today, 19:05 GMT",
    estimatedDelivery: "Arriving in ~1 minute",
  },
};