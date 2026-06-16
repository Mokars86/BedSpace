import React from 'react';
import { X, Printer, FileText } from 'lucide-react';

const LeaseAgreementModal = ({ reservation, owner, onClose }) => {
  if (!reservation) return null;

  const handlePrint = () => {
    window.print();
  };

  const agreementDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  const propertyDetails = reservation.listings?.title || reservation.listings?.designation || `Space #${reservation.listingId}`;
  const spaceType = reservation.spaceType || reservation.listings?.spaceType || 'BedSpace';
  const renterName = reservation.renterName || '__________________';
  const ownerName = owner?.name || '__________________';
  const amount = `${reservation.currency || '$'}${Number(reservation.amount).toFixed(2)}`;
  
  return (
    <div className="modal-backdrop" style={{ zIndex: 9999 }}>
      <div className="modal-content receipt-modal" style={{ maxWidth: '800px', padding: '0', overflow: 'hidden', borderRadius: '12px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        
        {/* Header - Action Bar */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 24px', background: 'var(--bg-main)', borderBottom: '1px solid var(--border-color)', alignItems: 'center' }}>
          <div style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} color="var(--primary-color)" />
            Lease Agreement Contract
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handlePrint} className="btn" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'white', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}>
              <Printer size={16} /> Print Contract
            </button>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Agreement Body */}
        <div id="lease-printable-area" style={{ padding: '40px 60px', background: 'white', color: 'black', overflowY: 'auto' }}>
          
          <h1 style={{ textAlign: 'center', fontSize: '28px', marginBottom: '8px', fontWeight: 'bold', fontFamily: 'serif' }}>RESIDENTIAL LEASE AGREEMENT</h1>
          <div style={{ textAlign: 'center', marginBottom: '32px', color: '#475569', fontStyle: 'italic' }}>
            Generated on {agreementDate}
          </div>

          <div style={{ lineHeight: '1.8', fontSize: '15px', color: '#0f172a' }}>
            <p>
              This Residential Lease Agreement (hereinafter "Agreement") is entered into on this <strong>{agreementDate}</strong>, by and between:
            </p>

            <div style={{ margin: '20px 0', padding: '16px', background: '#f8fafc', borderLeft: '4px solid #cbd5e1' }}>
              <strong>Landlord/Owner:</strong> {ownerName} <br />
              <strong>Tenant/Renter:</strong> {renterName}
            </div>

            <p>
              In consideration of the mutual covenants contained herein, the Landlord and Tenant agree as follows:
            </p>

            <h3 style={{ marginTop: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>1. Property Details</h3>
            <p>
              The Landlord agrees to lease to the Tenant, and the Tenant agrees to lease from the Landlord, the premises located at/described as: 
              <strong> {propertyDetails}</strong> (Type: {spaceType}).
            </p>

            <h3 style={{ marginTop: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>2. Term of Lease</h3>
            <p>
              The term of this lease shall commence on <strong>{reservation.checkIn}</strong> and shall terminate on <strong>{reservation.checkoutDate || 'an ongoing basis unless otherwise specified'}</strong>.
            </p>

            <h3 style={{ marginTop: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>3. Payment & Rent</h3>
            <p>
              The Tenant has agreed to pay the total sum of <strong>{amount}</strong> for the term specified above. The Landlord hereby acknowledges receipt of this payment.
            </p>

            <h3 style={{ marginTop: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>4. Rules & Regulations</h3>
            <ul style={{ marginLeft: '24px' }}>
              <li>The Tenant shall use the premises for residential purposes only.</li>
              <li>The Tenant agrees to keep the premises in good condition and not cause a nuisance to other occupants.</li>
              <li>Any damages caused by the Tenant will be the sole responsibility of the Tenant to repair or compensate.</li>
              <li>The Landlord is not responsible for personal property loss or damage of the Tenant.</li>
            </ul>

            <h3 style={{ marginTop: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>5. Acknowledgment</h3>
            <p>
              By signing below, both parties acknowledge they have read, understood, and agreed to the terms outlined in this Agreement. This document was generated electronically through the BedSpace platform and serves as a binding record between the participating parties.
            </p>

            {/* Signatures */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '60px' }}>
              <div style={{ width: '40%' }}>
                <div style={{ borderBottom: '1px solid black', height: '40px', marginBottom: '8px' }}></div>
                <div style={{ fontWeight: 'bold' }}>Landlord Signature</div>
                <div style={{ color: '#475569', fontSize: '14px', marginTop: '4px' }}>{ownerName}</div>
                <div style={{ color: '#475569', fontSize: '14px' }}>Date: ________________</div>
              </div>
              <div style={{ width: '40%' }}>
                <div style={{ borderBottom: '1px solid black', height: '40px', marginBottom: '8px' }}></div>
                <div style={{ fontWeight: 'bold' }}>Tenant Signature</div>
                <div style={{ color: '#475569', fontSize: '14px', marginTop: '4px' }}>{renterName}</div>
                <div style={{ color: '#475569', fontSize: '14px' }}>Date: ________________</div>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '60px', color: '#94a3b8', fontSize: '11px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              Mokars Tech (BedSpace Platform) provides this contract template for convenience but is not a party to this agreement and holds no liability.
            </div>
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
          #lease-printable-area {
            padding: 20px !important;
            overflow: visible !important;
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

export default LeaseAgreementModal;
