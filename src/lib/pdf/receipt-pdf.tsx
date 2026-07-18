// src/lib/pdf/receipt-pdf.tsx
// React PDF component for Arjuna Badminton Club fee payment receipts.
// Rendered server-side via @react-pdf/renderer — Node.js runtime only.
// No side effects, no Prisma calls, no external fetches.
// Images loaded from local project assets at module initialization -- one-time file read, not per-request, not from process.env or the database.
// Theme: white background, dark blue headings, green PAID badge, A4 portrait.

import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from '@react-pdf/renderer'

import fs from 'fs'
import path from 'path'

// ── Branding constants ──────────────────────────────────────────────────────────

const CLUB_NAME    = 'Arjuna Badminton Club'
const CLUB_ADDRESS = 'No. 74, Kodipalya Road, Near Ram Medicals, Kengeri, Bengaluru, Karnataka - 560060'
const CLUB_PHONE   = '+91 85488 87121'
const CLUB_EMAIL   = 'reachus2abc@gmail.com'
const CLUB_WEBSITE = 'https://www.arjunasportsclub.com'
const CLUB_GSTIN   = '29ASAPDO75P2ZD'

// Logo and signature are loaded from local project assets at module
// initialization -- one-time file read, not per-request. Not sourced
// from process.env or the database -- intentional per Phase 7.1 decision;
// club branding will be wired to the future Settings module instead.
const LOGO_PATH = path.join(process.cwd(), 'public', 'logo', 'asc_logo.png')
const SIG_PATH  = path.join(process.cwd(), 'public', 'logo', 'authorized_signature.png')

const LOGO_DATA_URI = `data:image/png;base64,` + fs.readFileSync(LOGO_PATH).toString('base64')
const SIG_DATA_URI  = `data:image/png;base64,` + fs.readFileSync(SIG_PATH).toString('base64')

// ── Colour palette ──────────────────────────────────────────────────────────────

const DARK_BLUE = '#1a3a5c'
const MID_BLUE  = '#2c5f8a'
const ACCENT    = '#e8f0f7'
const GREEN     = '#2e7d32'
const DIVIDER   = '#c8d8e8'
const TEXT_DARK = '#1a1a2e'
const TEXT_MID  = '#4a4a6a'

// ── Styles ──────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#ffffff',
    paddingTop:      40,
    paddingBottom:   40,
    paddingLeft:     48,
    paddingRight:    48,
    fontFamily:      'Helvetica',
    fontSize:        10,
    color:           TEXT_DARK,
  },
  // ── Header ──
  header: {
    flexDirection:     'row',
    alignItems:        'center',
    marginBottom:      20,
    paddingBottom:     16,
    borderBottomWidth: 2,
    borderBottomColor: DARK_BLUE,
  },
  logo: {
    width:       72,
    height:      72,
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  clubName: {
    fontSize:     18,
    fontFamily:   'Helvetica-Bold',
    color:        DARK_BLUE,
    marginBottom: 3,
  },
  clubAddress: {
    fontSize:     8.5,
    color:        TEXT_MID,
    marginBottom: 2,
    lineHeight:   1.4,
  },
  clubContact: {
    fontSize:     8.5,
    color:        TEXT_MID,
    marginBottom: 1,
  },
  clubGst: {
    fontSize:  8,
    color:     TEXT_MID,
    marginTop: 3,
  },
  // ── Title band ──
  titleBand: {
    backgroundColor:  DARK_BLUE,
    paddingVertical:  8,
    paddingHorizontal: 12,
    marginBottom:     18,
    borderRadius:     2,
    flexDirection:    'row',
    justifyContent:   'space-between',
    alignItems:       'center',
  },
  titleText: {
    fontSize:      14,
    fontFamily:    'Helvetica-Bold',
    color:         '#ffffff',
    letterSpacing: 1,
  },
  receiptNumberText: {
    fontSize:   11,
    fontFamily: 'Helvetica-Bold',
    color:      '#cce0f5',
  },
  // ── Sections ──
  sectionRow: {
    flexDirection: 'row',
    marginBottom:  14,
  },
  sectionLeft: {
    flex:            1,
    backgroundColor: ACCENT,
    borderRadius:    3,
    padding:         12,
    borderLeftWidth: 3,
    borderLeftColor: MID_BLUE,
    marginRight:     6,
  },
  sectionRight: {
    flex:            1,
    backgroundColor: ACCENT,
    borderRadius:    3,
    padding:         12,
    borderLeftWidth: 3,
    borderLeftColor: MID_BLUE,
    marginLeft:      6,
  },
  sectionTitle: {
    fontSize:          9,
    fontFamily:        'Helvetica-Bold',
    color:             DARK_BLUE,
    letterSpacing:     0.8,
    marginBottom:      8,
    borderBottomWidth: 1,
    borderBottomColor: DIVIDER,
    paddingBottom:     4,
  },
  row: {
    flexDirection: 'row',
    marginBottom:  5,
  },
  label: {
    width:      90,
    fontSize:   9,
    color:      TEXT_MID,
    fontFamily: 'Helvetica',
  },
  value: {
    flex:       1,
    fontSize:   9.5,
    color:      TEXT_DARK,
    fontFamily: 'Helvetica-Bold',
  },
  // ── Amount highlight ──
  amountBox: {
    backgroundColor: DARK_BLUE,
    borderRadius:    3,
    padding:         12,
    marginBottom:    14,
    flexDirection:   'row',
    justifyContent:  'space-between',
    alignItems:      'center',
  },
  amountLabel: {
    fontSize:   11,
    fontFamily: 'Helvetica-Bold',
    color:      '#cce0f5',
  },
  amountRight: {
    flexDirection: 'row',
    alignItems:    'center',
  },
  amountValue: {
    fontSize:    18,
    fontFamily:  'Helvetica-Bold',
    color:       '#ffffff',
    marginRight: 14,
  },
  paidBadge: {
    backgroundColor:  GREEN,
    borderRadius:     3,
    paddingVertical:  4,
    paddingHorizontal: 10,
  },
  paidText: {
    fontSize:      12,
    fontFamily:    'Helvetica-Bold',
    color:         '#ffffff',
    letterSpacing: 2,
  },
  // ── Signature ──
  signatureSection: {
    marginTop:   16,
    alignItems:  'flex-end',
  },
  signatureImage: {
    width:        140,
    height:        60,
    marginBottom:  2,
  },
  signatureLine: {
    width:         140,
    borderTopWidth: 1,
    borderTopColor: DARK_BLUE,
    paddingTop:     4,
  },
  signatureLabel: {
    fontSize:  8.5,
    color:     TEXT_MID,
    textAlign: 'center',
  },
  // ── Footer ──
  footer: {
    marginTop:     24,
    paddingTop:    10,
    borderTopWidth: 1,
    borderTopColor: DIVIDER,
    alignItems:    'center',
  },
  footerTagline: {
    fontSize:      9,
    color:         MID_BLUE,
    fontFamily:    'Helvetica-Bold',
    letterSpacing: 1.5,
    marginBottom:  3,
  },
  footerNote: {
    fontSize: 7.5,
    color:    TEXT_MID,
  },
})

// ── Types ───────────────────────────────────────────────────────────────────────

export interface ReceiptPdfData {
  receiptNumber: string
  studentName:   string
  studentPhone:  string
  batchName:     string
  sportName:     string
  coachName:     string
  feeMonth:      number    // 1-indexed
  feeYear:       number
  amountPaid:    string    // pre-serialised decimal e.g. "1500.00"
  paymentMethod: string    // "ONLINE" | "OFFLINE"
  paidAt:        string    // pre-formatted date string
}

// ── Month helper ─────────────────────────────────────────────────────────────────

function monthName(m: number): string {
  return new Date(2000, m - 1, 1).toLocaleString('en-IN', { month: 'long' })
}

// ── PDF component ────────────────────────────────────────────────────────────────

export function ReceiptPdf({ data }: { data: ReceiptPdfData }) {
  const methodLabel =
    data.paymentMethod === 'ONLINE' ? 'Online (Razorpay)' : 'Offline (Cash / Bank)'

  return (
    <Document
      title={`Receipt ${data.receiptNumber}`}
      author={CLUB_NAME}
      subject="Fee Payment Receipt"
    >
      <Page size="A4" style={styles.page}>

        {/* ── Header ── */}
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer's Image component has no alt prop; this renders into a PDF document, not a browser DOM, so web accessibility semantics don't apply */}
          <Image style={styles.logo} src={LOGO_DATA_URI} />
          <View style={styles.headerText}>
            <Text style={styles.clubName}>{CLUB_NAME}</Text>
            <Text style={styles.clubAddress}>{CLUB_ADDRESS}</Text>
            <Text style={styles.clubContact}>{CLUB_PHONE}  |  {CLUB_EMAIL}</Text>
            <Text style={styles.clubContact}>{CLUB_WEBSITE}</Text>
            <Text style={styles.clubGst}>GSTIN: {CLUB_GSTIN}</Text>
          </View>
        </View>

        {/* ── Title band ── */}
        <View style={styles.titleBand}>
          <Text style={styles.titleText}>FEE PAYMENT RECEIPT</Text>
          <Text style={styles.receiptNumberText}>{data.receiptNumber}</Text>
        </View>

        {/* ── Student + Receipt details ── */}
        <View style={styles.sectionRow}>
          <View style={styles.sectionLeft}>
            <Text style={styles.sectionTitle}>STUDENT DETAILS</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Name</Text>
              <Text style={styles.value}>{data.studentName}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Phone</Text>
              <Text style={styles.value}>{data.studentPhone}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Sport</Text>
              <Text style={styles.value}>{data.sportName}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Batch</Text>
              <Text style={styles.value}>{data.batchName}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Coach</Text>
              <Text style={styles.value}>{data.coachName}</Text>
            </View>
          </View>

          <View style={styles.sectionRight}>
            <Text style={styles.sectionTitle}>RECEIPT DETAILS</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Receipt No.</Text>
              <Text style={styles.value}>{data.receiptNumber}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Fee Period</Text>
              <Text style={styles.value}>
                {monthName(data.feeMonth)} {data.feeYear}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Payment Date</Text>
              <Text style={styles.value}>{data.paidAt}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Method</Text>
              <Text style={styles.value}>{methodLabel}</Text>
            </View>
          </View>
        </View>

        {/* ── Amount + PAID badge ── */}
        <View style={styles.amountBox}>
          <Text style={styles.amountLabel}>Amount Paid</Text>
          <View style={styles.amountRight}>
            <Text style={styles.amountValue}> Rs. {data.amountPaid}</Text>
            <View style={styles.paidBadge}>
              <Text style={styles.paidText}>PAID</Text>
            </View>
          </View>
        </View>

        {/* ── Authorised signature ── */}
        <View style={styles.signatureSection}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer's Image component has no alt prop; this renders into a PDF document, not a browser DOM, so web accessibility semantics don't apply */}
          <Image style={styles.signatureImage} src={SIG_DATA_URI} />
          <View style={styles.signatureLine}>
            <Text style={styles.signatureLabel}>Authorised Signatory</Text>
            <Text style={styles.signatureLabel}>{CLUB_NAME}</Text>
          </View>
        </View>

        {/* ── Footer ── */}
        <View style={styles.footer}>
          <Text style={styles.footerTagline}>Sports  |  Spirit  |  Life</Text>
          <Text style={styles.footerNote}>
            This is a computer-generated receipt and does not require a physical signature.
          </Text>
        </View>

      </Page>
    </Document>
  )
}
