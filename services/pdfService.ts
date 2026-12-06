import { jsPDF } from 'jspdf';
import { GrievanceTicket } from '../types';

export interface ComplaintPdfPayload extends Partial<GrievanceTicket> {
  govtRegistrationId?: string;
  ticketId?: string;
  roadName?: string;
  district?: string;
}

/**
 * Generates and downloads an official PDF copy of a raised civic complaint.
 * Returns the downloaded filename.
 */
export const downloadComplaintPdf = (ticket: ComplaintPdfPayload): string => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const regId = ticket.govtRegistrationId || ticket.ticketId || `RS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const createdDate = ticket.createdAt ? new Date(ticket.createdAt) : new Date();

  // Header Banner
  doc.setFillColor(10, 31, 23);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  doc.setTextColor(16, 185, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('GOVERNMENT OF INDIA • CIVICVISION AI GRIEVANCE DISPATCH', margin, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('OFFICIAL PUBLIC GRIEVANCE COMPLAINT COPY', margin, 20);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Registration ID: ${regId}   |   Generated: ${createdDate.toLocaleString()}`, margin, 28);

  let y = 43;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(12);
    doc.setFillColor(236, 253, 245);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setDrawColor(16, 185, 129);
    doc.line(margin, y, margin, y + 7);
    doc.setTextColor(6, 78, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(title, margin + 3, y + 4.8);
    y += 10;
  };

  const drawKeyValue = (label: string, value: string) => {
    const safeVal = value || 'N/A';
    const lines = doc.splitTextToSize(safeVal, contentWidth - 48);
    ensureSpace(lines.length * 5 + 2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`${label}:`, margin + 2, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(lines, margin + 46, y);
    y += Math.max(lines.length * 4.8, 5.5) + 1;
  };

  // Section 1: Registration & Authority Details
  drawSectionTitle('1. OFFICIAL REGISTRATION & NODAL AUTHORITY');
  drawKeyValue('Govt Registration ID', regId);
  if (ticket.ticketId) drawKeyValue('Internal Ticket ID', ticket.ticketId);
  drawKeyValue('Current Status', ticket.status || 'Reported');
  drawKeyValue('Target Govt Portal', ticket.govtPortal || 'CPGRAMS (MoRTH - Ministry of Road Transport)');
  drawKeyValue('Official Tracking URL', ticket.officialPortalUrl || 'https://pgportal.gov.in');
  drawKeyValue('Nodal Authority', ticket.nodalAuthority || 'Ministry of Road Transport & Highways - State PWD Wing');
  drawKeyValue('Citizen Charter SLA', `${ticket.slaDays || 15} Business Days`);
  y += 3;

  // Section 2: Hazard & Location Particulars
  drawSectionTitle('2. CIVIC HAZARD & GEOLOCATION PARTICULARS');
  drawKeyValue('Issue Category', ticket.issueCategory || 'Pothole & Crater');
  drawKeyValue('Road / Segment', ticket.roadName || 'Unspecified Road Segment');
  drawKeyValue('District / Zone', ticket.district || 'Unspecified Zone');
  if (ticket.gpsCoordinates) {
    drawKeyValue(
      'GPS Coordinates',
      `${ticket.gpsCoordinates.lat.toFixed(5)}° N, ${ticket.gpsCoordinates.lng.toFixed(5)}° E`
    );
  }
  drawKeyValue('AI Severity Score', `${ticket.severityScore ?? 0} / 100`);
  drawKeyValue('Defects Detected', String(ticket.potholeCount ?? 1));
  if (ticket.damageTypes && ticket.damageTypes.length > 0) {
    drawKeyValue('Damage Classification', ticket.damageTypes.join(', '));
  }
  y += 3;

  // Section 3: Environmental Impact
  if (ticket.environmentalImpact) {
    drawSectionTitle('3. ENVIRONMENTAL & SAFETY IMPACT');
    drawKeyValue('Water-Logging Risk', ticket.environmentalImpact.waterLoggingRisk);
    drawKeyValue('Dust / Air Index', ticket.environmentalImpact.dustPollutionScore);
    drawKeyValue('Erosion / Hazard', ticket.environmentalImpact.soilErosionHazard);
    y += 3;
  }

  // Section 4: AI Annotated Photographic Evidence
  if (ticket.imageUrl && ticket.imageUrl.startsWith('data:image/')) {
    drawSectionTitle('4. AI ANNOTATED PHOTOGRAPHIC EVIDENCE');
    try {
      const imgFormat = ticket.imageUrl.includes('image/png') ? 'PNG' : 'JPEG';
      const imgWidth = 110;
      const imgHeight = 68;
      ensureSpace(imgHeight + 6);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin + 2, y, imgWidth + 2, imgHeight + 2);
      doc.addImage(ticket.imageUrl, imgFormat, margin + 3, y + 1, imgWidth, imgHeight);
      y += imgHeight + 7;
    } catch {
      drawKeyValue('Evidence Note', 'Annotated image captured in portal session.');
    }
  }

  // Section 5: Citizen Dossier & Statutory Reference
  drawSectionTitle('5. CITIZEN DOSSIER & STATUTORY DECLARATION');
  const dossierText =
    ticket.citizenDossier ||
    `Statutory Reference: Motor Vehicles Act 1988 (Section 198A - Road Design & Maintenance Liability) & MoHUA Citizen Charter.\n\nCitizen Declaration: AI telemetry verified evidence logged via CivicVision AI Portal for immediate inspection and rectification.`;
  const dossierLines = doc.splitTextToSize(dossierText, contentWidth - 4);
  ensureSpace(dossierLines.length * 4.5 + 8);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(dossierLines, margin + 2, y);

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CivicVision AI • Automated Public Grievance Copy • Ref: ${regId}`,
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 18, pageHeight - 8);
  }

  const safeFileId = regId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Complaint_${safeFileId}.pdf`;
  doc.save(filename);
  return filename;
};
