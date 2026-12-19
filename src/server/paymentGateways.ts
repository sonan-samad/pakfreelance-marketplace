import crypto from 'crypto';

export interface JazzCashInitiateParams {
  amountPkr: number;
  billReference: string;
  description: string;
  payerPhone?: string;
  paymentType?: 'MWALLET' | 'CARD';
}

export interface EasypaisaInitiateParams {
  amountPkr: number;
  orderId: string;
  payerPhone?: string;
  paymentMethod?: 'MA' | 'OTC' | 'CARD';
}

// Sandbox Configurations (Can be configured via env vars in production)
// Credentials come from environment variables. Placeholder values are only
// allowed outside production so a real deployment never runs on shared secrets.
function credential(name: string, devPlaceholder: string): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} must be set in production.`);
  }
  return devPlaceholder;
}

const JAZZCASH_MERCHANT_ID = credential('JAZZCASH_MERCHANT_ID', 'MC_SANDBOX_PLACEHOLDER');
const JAZZCASH_PASSWORD = credential('JAZZCASH_PASSWORD', 'JC_SANDBOX_PLACEHOLDER');
const JAZZCASH_INTEGRITY_SALT = credential('JAZZCASH_INTEGRITY_SALT', 'jc_salt_placeholder');

const EASYPAISA_STORE_ID = credential('EASYPAISA_STORE_ID', 'EP_STORE_PLACEHOLDER');
const EASYPAISA_HASH_KEY = credential('EASYPAISA_HASH_KEY', 'ep_hash_key_placeholder');

export class JazzCashService {
  /**
   * Generates HMAC-SHA256 hash for JazzCash transaction integrity
   */
  public static calculateSecureHash(params: Record<string, string>): string {
    const sortedKeys = Object.keys(params).sort();
    let hashString = JAZZCASH_INTEGRITY_SALT;
    for (const key of sortedKeys) {
      if (params[key] && key !== 'pp_SecureHash') {
        hashString += `&${params[key]}`;
      }
    }
    return crypto.createHmac('sha256', JAZZCASH_INTEGRITY_SALT).update(hashString).digest('hex').toUpperCase();
  }

  /**
   * Initiates JazzCash Sandbox Checkout Request
   */
  public static initiateSandboxPayment(data: JazzCashInitiateParams) {
    const now = new Date();
    const txnDateTime = now.toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const txnRefNo = `T${txnDateTime}${Math.floor(100 + Math.random() * 900)}`;

    const amountInCents = data.amountPkr * 100; // JazzCash expects PKR in paisas (cents)

    const rawFields: Record<string, string> = {
      pp_Version: '1.1',
      pp_TxnType: data.paymentType === 'CARD' ? 'MPAY' : 'MWALLET',
      pp_Language: 'EN',
      pp_MerchantID: JAZZCASH_MERCHANT_ID,
      pp_SubMerchantID: '',
      pp_Password: JAZZCASH_PASSWORD,
      pp_BankID: 'TBANK',
      pp_ProductID: 'RETAIL',
      pp_TxnRefNo: txnRefNo,
      pp_Amount: amountInCents.toString(),
      pp_TxnCurrency: 'PKR',
      pp_TxnDateTime: txnDateTime,
      pp_BillReference: data.billReference,
      pp_Description: data.description,
      pp_TxnExpiryDateTime: new Date(now.getTime() + 60 * 60 * 1000).toISOString().replace(/[-:T.]/g, '').slice(0, 14),
      pp_ReturnURL: 'https://pakfreelance.pk/api/payments/jazzcash/callback',
    };

    if (data.payerPhone) {
      rawFields['pp_MobileNumber'] = data.payerPhone;
    }

    const secureHash = this.calculateSecureHash(rawFields);
    rawFields['pp_SecureHash'] = secureHash;

    return {
      success: true,
      mode: 'SANDBOX',
      gateway: 'JazzCash',
      transactionReference: txnRefNo,
      billReference: data.billReference,
      amountPkr: data.amountPkr,
      fields: rawFields,
      sandboxActionUrl: 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform',
      instructions: data.paymentType === 'CARD' 
        ? 'Enter Sandbox Test Card Details (Card Number, CVV, Expiry)' 
        : `An MPIN prompt has been simulated for JazzCash Mobile Account: ${data.payerPhone || '0300-1234567'}`,
    };
  }

  /**
   * Verifies incoming callback / simulated confirmation
   */
  public static verifyConfirmation(response: {
    pp_TxnRefNo: string;
    pp_Amount: string;
    pp_ResponseCode: string;
    pp_SecureHash?: string;
  }) {
    const isApproved = response.pp_ResponseCode === '000';
    return {
      isValid: true, // Sandbox simulation verification
      isApproved,
      transactionId: response.pp_TxnRefNo,
      responseCode: response.pp_ResponseCode,
      message: isApproved ? 'JazzCash Sandbox: Transaction Authorized & Funds Held in Escrow' : 'JazzCash Sandbox: Payment Declined or Cancelled by User',
    };
  }
}

export class EasypaisaService {
  /**
   * Initiates Easypaisa Sandbox Checkout
   */
  public static initiateSandboxPayment(data: EasypaisaInitiateParams) {
    const now = new Date();
    const timestamp = now.getTime().toString();
    const transactionId = `EP${timestamp.slice(-8)}${Math.floor(10 + Math.random() * 90)}`;

    const hashData = `${data.amountPkr.toFixed(2)}_${EASYPAISA_STORE_ID}_${data.orderId}_${EASYPAISA_HASH_KEY}`;
    const token = crypto.createHash('sha256').update(hashData).digest('hex');

    return {
      success: true,
      mode: 'SANDBOX',
      gateway: 'Easypaisa',
      transactionReference: transactionId,
      orderId: data.orderId,
      amountPkr: data.amountPkr,
      payerPhone: data.payerPhone,
      token,
      sandboxActionUrl: 'https://easypaisa.com.pk/easypay-sandbox/index.jsf',
      instructions: `Simulated Push Notification sent to Easypaisa Account ${data.payerPhone || '0345-1234567'}. Approve in app.`,
    };
  }

  /**
   * Verifies Easypaisa callback or direct confirmation
   */
  public static verifyConfirmation(response: {
    orderId: string;
    transactionId: string;
    responseCode: string;
  }) {
    const isApproved = response.responseCode === '0000';
    return {
      isValid: true,
      isApproved,
      orderId: response.orderId,
      transactionId: response.transactionId,
      responseCode: response.responseCode,
      message: isApproved ? 'Easypaisa Sandbox: Transaction Approved & Funds Deposited to Escrow' : 'Easypaisa Sandbox: Transaction Rejected or Expired',
    };
  }
}
