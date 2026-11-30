'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BiPrinter,
  BiCheckCircle,
  BiCheckShield,
  BiArrowBack,
  BiReceipt,
  BiBarcode,
  BiCheck,
  BiInfoCircle,
  BiRefresh,
} from 'react-icons/bi';
import { MdOutlineTakeoutDining } from 'react-icons/md';

export default function ThermalBagSealPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPrinted, setIsPrinted] = useState(false);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePrint = () => {
    setIsPrinted(true);
    showNotification('Dispatched 80x120mm Seal to Epson TM-L90 Plus (Printer Station #02)');
    if (typeof window !== 'undefined') {
      // Optional print trigger
      // window.print();
    }
  };

  return (
    <div
      className="min-vh-100 py-4 px-2 px-md-4"
      style={{
        backgroundColor: '#070D18',
        color: '#E2E8F0',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className="position-fixed top-0 start-50 translate-middle-x mt-4 px-4 py-2 rounded-pill shadow-lg border border-emerald-500 text-white d-flex align-items-center gap-2"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.95)',
            zIndex: 9999,
            backdropFilter: 'blur(8px)',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <BiCheckCircle size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="mx-auto" style={{ maxWidth: '960px' }}>
        {/* Top Header */}
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <Link
              href="/owner/dashboard"
              className="btn btn-sm rounded-circle p-2 text-white"
              style={{ backgroundColor: '#131B2E', border: '1px solid #1E293B' }}
            >
              <BiArrowBack size={18} />
            </Link>
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span
                  className="d-inline-block rounded-circle"
                  style={{ width: '8px', height: '8px', backgroundColor: '#10B981', boxShadow: '0 0 8px #10B981' }}
                />
                <span className="fw-bold tracking-wider" style={{ fontSize: '11px', color: '#10B981', letterSpacing: '1px' }}>
                  HARDWARE STATION #02 &bull; EPSON TM-L90 PLUS
                </span>
              </div>
              <h1 className="fw-bold text-white mb-0" style={{ fontSize: '24px' }}>
                Thermal Bag Seal Label Sticker
              </h1>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="badge rounded-pill px-3 py-1 font-monospace" style={{ backgroundColor: '#131B2E', border: '1px solid #1E293B', color: '#94A3B8', fontSize: '11.5px' }}>
              80 &times; 120mm &bull; Die-Cut Adhesive
            </span>
            <button
              type="button"
              onClick={() => showNotification('Calibrated printer feed & sensor gap')}
              className="btn btn-sm text-white px-3 py-1.5 rounded-3 fw-semibold"
              style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12px' }}
            >
              Calibrate Cutter
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="btn btn-sm d-flex align-items-center gap-1.5 px-3.5 py-1.5 rounded-3 fw-semibold text-white"
              style={{ backgroundColor: '#4F46E5', border: 'none', fontSize: '12px', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)' }}
            >
              <BiPrinter size={16} />
              <span>Print &amp; Apply Seal #ST-884</span>
            </button>
          </div>
        </div>

        {/* Content Layout: Left Sticker Preview, Right Checklist */}
        <div className="row g-4 justify-content-center">
          {/* Left Column: Physical Sticker Preview */}
          <div className="col-12 col-md-7 col-lg-6">
            {/* Sticker Outer Wrapper (white thermal label with die-cut rounded borders) */}
            <div
              className="mx-auto rounded-4 p-4 text-dark position-relative shadow-lg"
              style={{
                maxWidth: '400px',
                backgroundColor: '#FFFFFF',
                color: '#111827',
                border: '2px solid #E2E8F0',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
                fontFamily: "'Courier New', Courier, monospace",
              }}
            >
              {/* Die-cut top perforations simulation */}
              <div
                className="position-absolute start-0 end-0 text-center"
                style={{ top: '-10px', height: '10px', overflow: 'hidden' }}
              >
                <div style={{ letterSpacing: '4px', fontSize: '8px', color: '#CBD5E1' }}>
                  - - - - - - - - - - - - - - - - - - - - - - - -
                </div>
              </div>

              {/* Security Seal Code */}
              <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom border-dark">
                <span className="fw-bold" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>
                  SECURITY SEAL #ST-884-26
                </span>
                <span className="fw-bold text-uppercase" style={{ fontSize: '9px', border: '1px solid #000', padding: '1px 4px' }}>
                  HOT DISPATCH
                </span>
              </div>

              {/* Restaurant Header */}
              <div className="text-center mb-2">
                <div className="fw-bold text-uppercase" style={{ fontSize: '17px', letterSpacing: '1px', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  The Amber Oak Bistro
                </div>
                <div style={{ fontSize: '9.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Fresh Kitchen Dispatch &bull; Tamper-Evident Bag Seal
                </div>
              </div>

              {/* Warning Strip */}
              <div
                className="text-center py-1 px-2 my-2 fw-bold text-uppercase"
                style={{
                  backgroundColor: '#000000',
                  color: '#FFFFFF',
                  fontSize: '9px',
                  letterSpacing: '0.5px',
                }}
              >
                DO NOT ACCEPT IF TEAR STRIP BROKEN &bull; यदि सील टूटी हो तो न लें
              </div>

              {/* Big Dispatch Token Box */}
              <div className="p-2.5 my-2 border border-2 border-dark text-center">
                <div className="fw-bold" style={{ fontSize: '10px', textTransform: 'uppercase' }}>
                  DISPATCH TOKEN
                </div>
                <div className="fw-bold" style={{ fontSize: '32px', lineHeight: 1.1, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  #K-042
                </div>
                <div className="d-flex justify-content-between px-2 mt-1" style={{ fontSize: '9.5px' }}>
                  <span>12:44 PM &bull; 18 NOV</span>
                  <span>ORDER #AOB-2026-042</span>
                </div>
              </div>

              {/* Packed Dish Manifest */}
              <div className="my-2">
                <div className="d-flex justify-content-between align-items-center mb-1 pb-1 border-bottom border-dark">
                  <span className="fw-bold text-uppercase" style={{ fontSize: '10px' }}>
                    Packed Dish Manifest
                  </span>
                  <span className="fw-bold" style={{ fontSize: '9px' }}>
                    [3/3 VERIFIED]
                  </span>
                </div>

                <div className="py-1">
                  <div className="d-flex justify-content-between fw-bold" style={{ fontSize: '11px' }}>
                    <span>2x Butter Chicken Combo Box</span>
                    <span>OK</span>
                  </div>
                  <div style={{ fontSize: '9px', color: '#4B5563' }}>
                    &bull; 2 Rumali Roti + Jeera Basmati Pulao
                  </div>
                </div>

                <div className="py-1">
                  <div className="d-flex justify-content-between fw-bold" style={{ fontSize: '11px' }}>
                    <span>1x Murgh Tikka Smokey [Full]</span>
                    <span>OK</span>
                  </div>
                  <div style={{ fontSize: '9px', color: '#4B5563' }}>
                    &bull; Spicy &bull; Angaar Style Char
                  </div>
                </div>

                <div className="py-1">
                  <div className="d-flex justify-content-between fw-bold" style={{ fontSize: '11px' }}>
                    <span>1x Gulab Jamun (2 pcs)</span>
                    <span>OK</span>
                  </div>
                  <div style={{ fontSize: '9px', color: '#4B5563' }}>
                    &bull; Packed in Heat Retain Tub
                  </div>
                </div>

                <div className="d-flex justify-content-between pt-1 mt-1 border-top border-dark" style={{ fontSize: '9.5px' }}>
                  <span>Cutlery &amp; Napkins Included</span>
                  <span className="fw-bold">Weight: ~1.42 kg</span>
                </div>
              </div>

              {/* Barcode Strip */}
              <div className="text-center my-3">
                {/* SVG Code 128 Barcode */}
                <svg width="260" height="42" viewBox="0 0 260 42" className="mx-auto d-block">
                  <rect x="0" y="0" width="3" height="34" fill="#000" />
                  <rect x="5" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="9" y="0" width="4.5" height="34" fill="#000" />
                  <rect x="16" y="0" width="2" height="34" fill="#000" />
                  <rect x="20" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="24" y="0" width="5" height="34" fill="#000" />
                  <rect x="32" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="36" y="0" width="3" height="34" fill="#000" />
                  <rect x="42" y="0" width="4" height="34" fill="#000" />
                  <rect x="49" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="54" y="0" width="3" height="34" fill="#000" />
                  <rect x="60" y="0" width="5" height="34" fill="#000" />
                  <rect x="68" y="0" width="2" height="34" fill="#000" />
                  <rect x="73" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="78" y="0" width="4" height="34" fill="#000" />
                  <rect x="85" y="0" width="2" height="34" fill="#000" />
                  <rect x="90" y="0" width="5" height="34" fill="#000" />
                  <rect x="98" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="103" y="0" width="3" height="34" fill="#000" />
                  <rect x="109" y="0" width="4" height="34" fill="#000" />
                  <rect x="116" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="121" y="0" width="3" height="34" fill="#000" />
                  <rect x="127" y="0" width="5" height="34" fill="#000" />
                  <rect x="135" y="0" width="2" height="34" fill="#000" />
                  <rect x="140" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="145" y="0" width="4" height="34" fill="#000" />
                  <rect x="152" y="0" width="2" height="34" fill="#000" />
                  <rect x="157" y="0" width="5" height="34" fill="#000" />
                  <rect x="165" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="170" y="0" width="3" height="34" fill="#000" />
                  <rect x="176" y="0" width="4" height="34" fill="#000" />
                  <rect x="183" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="188" y="0" width="3" height="34" fill="#000" />
                  <rect x="194" y="0" width="5" height="34" fill="#000" />
                  <rect x="202" y="0" width="2" height="34" fill="#000" />
                  <rect x="207" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="212" y="0" width="4" height="34" fill="#000" />
                  <rect x="219" y="0" width="2" height="34" fill="#000" />
                  <rect x="224" y="0" width="5" height="34" fill="#000" />
                  <rect x="232" y="0" width="1.5" height="34" fill="#000" />
                  <rect x="237" y="0" width="3" height="34" fill="#000" />
                  <rect x="243" y="0" width="4" height="34" fill="#000" />
                  <rect x="250" y="0" width="2" height="34" fill="#000" />
                  <rect x="255" y="0" width="3" height="34" fill="#000" />
                </svg>
                <div style={{ fontSize: '9px', letterSpacing: '2px', marginTop: '2px' }}>
                  *ST-884-K042-2026*
                </div>
              </div>

              {/* Destination Tag */}
              <div className="d-flex justify-content-between align-items-center pt-2 border-top border-dark" style={{ fontSize: '10px' }}>
                <span className="fw-bold">Swiggy Express Fleet</span>
                <span className="fw-bold">Pickup in ~5 min</span>
              </div>
            </div>
          </div>

          {/* Right Column: Checklist & Operating Instructions */}
          <div className="col-12 col-md-5 col-lg-5">
            {/* Bag Seal Checklist */}
            <div className="p-4 rounded-4 mb-3" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h3 className="fw-bold text-white mb-0" style={{ fontSize: '15px' }}>
                  Bag Seal Checklist
                </h3>
                <span className="badge rounded-pill px-2 py-0.5 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}>
                  Tray #08 Ready
                </span>
              </div>

              <div className="d-flex align-items-center gap-2.5 py-2 border-bottom border-secondary border-opacity-20">
                <span className="p-1 rounded-circle bg-emerald-500 bg-opacity-20 text-emerald-400">
                  <BiCheck size={16} style={{ color: '#10B981' }} />
                </span>
                <div>
                  <div className="fw-semibold text-white" style={{ fontSize: '12.5px' }}>
                    Thermal Seal Integrity
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Gravy tubs lid-locked &amp; grease foil applied</div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2.5 py-2 border-bottom border-secondary border-opacity-20">
                <span className="p-1 rounded-circle bg-emerald-500 bg-opacity-20 text-emerald-400">
                  <BiCheck size={16} style={{ color: '#10B981' }} />
                </span>
                <div>
                  <div className="fw-semibold text-white" style={{ fontSize: '12.5px' }}>
                    Eco Cutlery Kit
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>2 Wooden Spoons + 4 Tissue Napkins inside</div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2.5 py-2">
                <span className="p-1 rounded-circle bg-emerald-500 bg-opacity-20 text-emerald-400">
                  <BiCheck size={16} style={{ color: '#10B981' }} />
                </span>
                <div>
                  <div className="fw-semibold text-white" style={{ fontSize: '12.5px' }}>
                    Rider Barcode Verification
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Scannable by Swiggy/Zomato delivery partner</div>
                </div>
              </div>
            </div>

            {/* Self-Adhesive Security Rule */}
            <div className="p-4 rounded-4 mb-4" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center gap-2 mb-2">
                <BiCheckShield size={20} style={{ color: '#F59E0B' }} />
                <h4 className="fw-bold text-white mb-0" style={{ fontSize: '14px' }}>
                  Self-Adhesive Security Rule
                </h4>
              </div>
              <p className="mb-3" style={{ fontSize: '12px', color: '#94A3B8' }}>
                Sticker must straddle both carry bag handles and cover 60% of the paper mouth fold. Instant tear marks on peel.
              </p>

              <div className="d-flex gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn btn-sm flex-fill py-2 rounded-3 fw-semibold text-white d-flex align-items-center justify-content-center gap-1.5"
                  style={{ backgroundColor: '#10B981', border: 'none', fontSize: '12.5px' }}
                >
                  <BiPrinter size={16} />
                  <span>{isPrinted ? 'Re-Print Seal' : 'Print Seal Now'}</span>
                </button>
                <Link
                  href="/queue-board"
                  className="btn btn-sm flex-fill py-2 rounded-3 fw-semibold text-white d-flex align-items-center justify-content-center gap-1.5"
                  style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12.5px' }}
                >
                  <span>TV Queue Board</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
