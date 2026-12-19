import React, { useState } from 'react';
import { Milestone } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  ShieldCheck,
  Smartphone,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Lock,
} from 'lucide-react';

interface PaymentModalProps {
  milestone: Milestone;
  onClose: () => void;
  onSuccess: (updatedMilestone: Milestone) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  milestone,
  onClose,
  onSuccess,
}) => {
  const { token, refreshAuth } = useAuth();
  const [gateway, setGateway] = useState<'jazzcash' | 'easypaisa'>('jazzcash');
  const [jazzcashType, setJazzcashType] = useState<'MWALLET' | 'CARD'>('MWALLET');
  const [phone, setPhone] = useState('03001234567');
  const [mpin, setMpin] = useState('1234');
  const [cardNumber, setCardNumber] = useState('4123 4567 8901 2345');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('987');
  const [step, setStep] = useState<'details' | 'authenticating' | 'success' | 'error'>('details');
  const [isProcessing, setIsProcessing] = useState(false);
  const [txDetails, setTxDetails] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleInitiateAndConfirm = async () => {
    setIsProcessing(true);
    setErrorMessage('');
    setStep('authenticating');

    try {
      if (gateway === 'jazzcash') {
        // Step 1: Initiate
        const initRes = await fetch('/api/payments/jazzcash/initiate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            milestoneId: milestone.id,
            payerPhone: phone,
            paymentType: jazzcashType,
          }),
        });

        if (!initRes.ok) throw new Error('Failed to initiate JazzCash transaction');
        const initData = await initRes.json();

        // Simulate 1.2s sandbox network roundtrip
        await new Promise((r) => setTimeout(r, 1200));

        // Step 2: Confirm & deposit to Escrow
        const confirmRes = await fetch('/api/payments/jazzcash/confirm', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            milestoneId: milestone.id,
            transactionReference: initData.transactionReference,
            payerPhone: phone,
            amountPkr: milestone.amountPkr,
          }),
        });

        if (!confirmRes.ok) throw new Error('JazzCash payment confirmation failed');
        const confirmData = await confirmRes.json();

        setTxDetails(confirmData);
        setStep('success');
        await refreshAuth();
        onSuccess(confirmData.milestone);
      } else {
        // Easypaisa Sandbox
        const initRes = await fetch('/api/payments/easypaisa/initiate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            milestoneId: milestone.id,
            payerPhone: phone,
          }),
        });

        if (!initRes.ok) throw new Error('Failed to initiate Easypaisa transaction');
        const initData = await initRes.json();

        await new Promise((r) => setTimeout(r, 1200));

        const confirmRes = await fetch('/api/payments/easypaisa/confirm', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            milestoneId: milestone.id,
            transactionReference: initData.transactionReference,
            payerPhone: phone,
            amountPkr: milestone.amountPkr,
          }),
        });

        if (!confirmRes.ok) throw new Error('Easypaisa payment confirmation failed');
        const confirmData = await confirmRes.json();

        setTxDetails(confirmData);
        setStep('success');
        await refreshAuth();
        onSuccess(confirmData.milestone);
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      setErrorMessage(err.message || 'Payment simulation failed');
      setStep('error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold">Pakistani Local Payment Gateway (Sandbox)</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Amount & Milestone banner */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Milestone Escrow Deposit
            </span>
            <p className="text-sm font-bold text-slate-900 truncate max-w-xs">{milestone.title}</p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500">Amount to Hold:</span>
            <p className="text-lg font-bold text-emerald-700">PKR {milestone.amountPkr.toLocaleString()}</p>
          </div>
        </div>

        {/* Body based on step */}
        <div className="p-6">
          {step === 'details' && (
            <div className="space-y-5">
              
              {/* Payment Method Switcher */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Local Payment Gateway:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setGateway('jazzcash');
                      setPhone('03001234567');
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                      gateway === 'jazzcash'
                        ? 'border-red-500 bg-red-50/50 ring-2 ring-red-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-red-700">JazzCash</span>
                      <Smartphone className="w-4 h-4 text-red-600" />
                    </div>
                    <p className="text-[11px] text-slate-500">Mobile Account & Debit Card</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGateway('easypaisa');
                      setPhone('03451234567');
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                      gateway === 'easypaisa'
                        ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-600/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-emerald-700">Easypaisa</span>
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-[11px] text-slate-500">Mobile Account & In-App Auth</p>
                  </button>
                </div>
              </div>

              {/* Gateway-specific details */}
              {gateway === 'jazzcash' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 border-b border-slate-200 pb-2">
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="radio"
                        checked={jazzcashType === 'MWALLET'}
                        onChange={() => setJazzcashType('MWALLET')}
                        className="text-red-600"
                      />
                      <span>JazzCash Mobile Account (MWALLET)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="radio"
                        checked={jazzcashType === 'CARD'}
                        onChange={() => setJazzcashType('CARD')}
                        className="text-red-600"
                      />
                      <span>Sandbox Card (MPAY)</span>
                    </label>
                  </div>

                  {jazzcashType === 'MWALLET' ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          JazzCash Mobile Number:
                        </label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="03001234567"
                          className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-red-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-500">
                          Format: 03XXXXXXXXX (Test sandbox number)
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Sandbox Test MPIN (4 Digits):
                        </label>
                        <input
                          type="password"
                          maxLength={4}
                          value={mpin}
                          onChange={(e) => setMpin(e.target.value)}
                          placeholder="1234"
                          className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-red-500 focus:outline-none font-mono"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Sandbox Test Card Number:
                        </label>
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Expiry (MM/YY):
                          </label>
                          <input
                            type="text"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            CVV:
                          </label>
                          <input
                            type="password"
                            maxLength={3}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {gateway === 'easypaisa' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Easypaisa Account Number:
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03451234567"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="text-[10px] text-slate-500">
                      A simulated push notification approval prompt will be sent to this number.
                    </span>
                  </div>
                </div>
              )}

              {/* Escrow Assurance Box */}
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900 leading-relaxed">
                  <strong>Milestone Escrow Guarantee:</strong> This payment will NOT be transferred directly to the freelancer yet. It is held securely in the platform’s escrow ledger. You will review the work deliverable and only release funds when satisfied.
                </div>
              </div>

              {/* Sandbox notice */}
              <div className="text-[11px] text-slate-500 bg-slate-100 p-2.5 rounded-md">
                <strong>Sandbox Simulation:</strong> This environment simulates official JazzCash / Easypaisa payment APIs with HMAC verification and ledger debiting. No real currency is transferred.
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleInitiateAndConfirm}
                  className={`px-5 py-2.5 text-xs font-bold text-white rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-2 ${
                    gateway === 'jazzcash'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Fund PKR {milestone.amountPkr.toLocaleString()} to Escrow</span>
                </button>
              </div>

            </div>
          )}

          {step === 'authenticating' && (
            <div className="py-8 text-center space-y-4">
              <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto" />
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Communicating with {gateway === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} Sandbox API...
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Verifying transaction payload, computing SHA256 integrity hash, and holding deposit in platform escrow ledger.
                </p>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <div>
                <h4 className="text-base font-bold text-slate-900">Payment Successfully Held in Escrow!</h4>
                <p className="text-xs text-slate-600 mt-1">
                  {gateway === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} authorized transaction. Milestone status is now <strong>FUNDED</strong>.
                </p>
              </div>

              {txDetails && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-left text-xs space-y-1.5 font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Escrow Ref:</span>
                    <span className="font-bold text-slate-900">{txDetails.escrowReference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Gateway TxID:</span>
                    <span className="text-slate-700">{txDetails.transactionReference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Amount Held:</span>
                    <span className="font-bold text-emerald-700">PKR {milestone.amountPkr.toLocaleString()}</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Return to Contract
              </button>
            </div>
          )}

          {step === 'error' && (
            <div className="py-6 text-center space-y-4">
              <AlertCircle className="w-12 h-12 text-red-600 mx-auto" />
              <div>
                <h4 className="text-base font-bold text-slate-900">Payment Simulation Failed</h4>
                <p className="text-xs text-red-600 mt-1">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => setStep('details')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
              >
                Try Again
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
