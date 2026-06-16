import React from 'react';
import { X, Printer, CheckCircle, FileText } from 'lucide-react';

const ReceiptModal = ({ reservation, owner, onClose }) => {
  if (!reservation) return null;

  const handlePrint = () => {
    window.print();
  };

  const receiptDate = new Date(reservation.activatedAt || reservation.timestamp || new Date()).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  
  const transactionId = (reservation.id || Math.random().toString(36).substring(7)).split('-')[0].toUpperCase();

  return (
    <div className="modal-backdrop" style={{ zIndex: 9999 }}>
      <div className="modal-content receipt-modal" style={{ maxWidth: '600px', padding: '0', overflow: 'hidden', borderRadius: '12px' }}>
        
        {/* Header - Action Bar */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 24px', background: 'var(--bg-main)', borderBottom: '1px solid var(--border-color)', alignItems: 'center' }}>
          <div style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} color="var(--primary-color)" />
            Payment Receipt
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handlePrint} className="btn" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'white', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}>
              <Printer size={16} /> Print
            </button>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div id="receipt-printable-area" style={{ padding: '40px', background: 'white', color: 'black' }}>
          
          {/* Company & Receipt Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <img src="/favicon.png" alt="BedSpace Logo" style={{ width: '40px', height: '40px', borderRadius: '8px' }} />
                <span style={{ fontSize: '24px', fontWeight: '900', letterSpacing: '-0.5px' }}>BedSpace</span>
              </div>
              <div style={{ color: '#64748b', fontSize: '14px', lineHeight: '1.5' }}>
                123 Housing Estate Road<br />
                Accra, Ghana<br />
                support@bedspace.app
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h1 style={{ margin: '0 0 8px 0', fontSize: '32px', color: '#0f172a', fontWeight: '800' }}>RECEIPT</h1>
              <div style={{ color: '#64748b', fontSize: '14px' }}>Receipt #: {transactionId}</div>
              <div style={{ color: '#64748b', fontSize: '14px' }}>Date: {receiptDate}</div>
              <div style={{ marginTop: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#dcfce7', color: '#166534', padding: '4px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: 'bold' }}>
                <CheckCircle size={14} /> PAID
              </div>
            </div>
          </div>

          {/* Billing Info */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px', background: '#f8fafc', padding: '20px', borderRadius: '8px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px', fontWeight: 'bold' }}>Billed To</div>
              <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#0f172a' }}>{reservation.renterName || 'Renter'}</div>
              {reservation.renterEmail && <div style={{ color: '#64748b', fontSize: '14px' }}>{reservation.renterEmail}</div>}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px', fontWeight: 'bold' }}>Property Owner</div>
              <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#0f172a' }}>{owner?.name || 'Property Owner'}</div>
              {owner?.phone && <div style={{ color: '#64748b', fontSize: '14px' }}>{owner.phone}</div>}
            </div>
          </div>

          {/* Line Items */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '32px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                <th style={{ padding: '12px 0', textAlign: 'left', color: '#64748b', fontSize: '13px', textTransform: 'uppercase' }}>Description</th>
                <th style={{ padding: '12px 0', textAlign: 'center', color: '#64748b', fontSize: '13px', textTransform: 'uppercase' }}>Period</th>
                <th style={{ padding: '12px 0', textAlign: 'right', color: '#64748b', fontSize: '13px', textTransform: 'uppercase' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '16px 0', verticalAlign: 'top' }}>
                  <div style={{ fontWeight: 'bold', color: '#0f172a', fontSize: '15px' }}>{reservation.listings?.title || reservation.listings?.designation || `Space #${reservation.listingId}`}</div>
                  <div style={{ color: '#64748b', fontSize: '13px', marginTop: '4px' }}>Space Type: {reservation.spaceType || reservation.listings?.spaceType || 'BedSpace'}</div>
                </td>
                <td style={{ padding: '16px 0', verticalAlign: 'top', textAlign: 'center', color: '#475569', fontSize: '14px' }}>
                  {reservation.checkIn} <br/> to <br/> {reservation.checkoutDate || 'Ongoing'}
                </td>
                <td style={{ padding: '16px 0', verticalAlign: 'top', textAlign: 'right', fontWeight: 'bold', color: '#0f172a', fontSize: '15px' }}>
                  {reservation.currency || '$'}{Number(reservation.amount).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '40px' }}>
            <div style={{ width: '250px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '14px' }}>
                <span>Subtotal</span>
                <span>{reservation.currency || '$'}{Number(reservation.amount).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 0', fontWeight: '900', fontSize: '20px', color: '#0f172a' }}>
                <span>Total Paid</span>
                <span>{reservation.currency || '$'}{Number(reservation.amount).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '24px' }}>
            Thank you for your business. This receipt is generated automatically upon the owner confirming payment. <br />
            Mokars Tech facilitates the platform but is not liable for disputes.
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          .receipt-modal, .receipt-modal * {
            visibility: visible;
          }
          .receipt-modal {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
            box-shadow: none !important;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          #receipt-printable-area {
            padding: 20px !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}} />
    </div>
  );
};

export default ReceiptModal;
