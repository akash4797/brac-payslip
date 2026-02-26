"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";

type CourseInfo = {
  courseId: string;
  courseTitle: string;
  academicCredit: string;
  financialCredit: string;
  registrationDate: string;
  rpRt: string;
  amount: string;
  remarks: string;
};

type ParticularInfo = {
  particular: string;
  amount: string;
};

const BANK_ROWS = [
  ["BRAC Bank", "BRAC University Collection Account", "150120013206002"],
  ["DHAKA BANK PLC", "BRAC University", "2251500000640"],
  ["Dutch-Bangla Bank PLC.", "BRAC University", "1931200004169"],
  ["ONE BANK PLC", "BRAC University", "002300000464"],
  ["PRIME BANK PLC", "BRAC University", "2110311003330"],
  ["Pubali Bank PLC.", "BRAC UNIVERSITY", "367102002388"],
  ["Southeast Bank PLC", "BRAC University", "70211310000092"],
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    value
  );
}

function parseAmount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toDateTimeLocalValue(date: Date) {
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDateForPdf(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (input: number) => String(input).padStart(2, "0");
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = pad(date.getMinutes());
  const period = hours >= 12 ? "PM" : "AM";
  hours %= 12;
  hours = hours || 12;
  return `${day}/${month}/${year} ${pad(hours)}:${minutes} ${period}`;
}

function convertHundreds(value: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  if (value === 0) return "";
  if (value < 20) return ones[value];
  if (value < 100) {
    return `${tens[Math.floor(value / 10)]}${value % 10 ? ` ${ones[value % 10]}` : ""
      }`;
  }
  return `${ones[Math.floor(value / 100)]} Hundred${value % 100 ? ` ${convertHundreds(value % 100)}` : ""
    }`;
}

function toWords(value: number): string {
  const normalized = Math.floor(Math.max(0, value));
  if (!normalized) return "Taka Zero Only.";

  const scales = [
    { divisor: 10000000, label: "Crore" },
    { divisor: 100000, label: "Lakh" },
    { divisor: 1000, label: "Thousand" },
  ];

  let remainder = normalized;
  const parts: string[] = [];

  scales.forEach(({ divisor, label }) => {
    const chunk = Math.floor(remainder / divisor);
    if (chunk) {
      parts.push(`${convertHundreds(chunk)} ${label}`);
      remainder %= divisor;
    }
  });

  if (remainder) {
    parts.push(convertHundreds(remainder));
  }

  return `Taka ${parts.join(" ").replace(/\s+/g, " ").trim()} Only.`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load image: ${src}`));
    image.src = src;
  });
}

export default function Home() {
  const previewRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [session, setSession] = useState("Spring 2026");
  const [studentId, setStudentId] = useState("1000060144");
  const [studentName, setStudentName] = useState("Anika Akter Ana");
  const [programmeName, setProgrammeName] = useState(
    "MASTER OF BUSINESS ADMINISTRATION"
  );
  const [payslipId, setPayslipId] = useState("261024543");
  const [payslipGenerationDate, setPayslipGenerationDate] = useState(
    toDateTimeLocalValue(new Date())
  );
  const [studentContactNumber, setStudentContactNumber] = useState(
    "+8801709913103"
  );
  const [presentAddress, setPresentAddress] = useState(
    "Purana Paltan Culvert road, Dhaka City Corporation, Dhaka, Dhaka"
  );
  const [deadline, setDeadline] = useState("17 February 2026");
  const [lessAmount, setLessAmount] = useState("0");
  const [courses, setCourses] = useState<CourseInfo[]>([
    {
      courseId: "BUS524",
      courseTitle: "QUANTITATIVE TECHNIQUES IN BUSINESS OPERATIONS",
      academicCredit: "3",
      financialCredit: "3",
      registrationDate: toDateTimeLocalValue(new Date()),
      rpRt: "N/M",
      amount: "21600",
      remarks: "",
    },
  ]);
  const [particulars, setParticulars] = useState<ParticularInfo[]>([
    { particular: "Semester Fee", amount: "4500" },
    { particular: "Library Membership Fee", amount: "2500" },
  ]);

  const totals = useMemo(() => {
    const academicTotal = courses.reduce(
      (sum, row) => sum + parseAmount(row.academicCredit),
      0
    );
    const financialTotal = courses.reduce(
      (sum, row) => sum + parseAmount(row.financialCredit),
      0
    );
    const courseFee = courses.reduce((sum, row) => sum + parseAmount(row.amount), 0);
    const additionalTotal = particulars.reduce(
      (sum, row) => sum + parseAmount(row.amount),
      0
    );
    const grossPayable = courseFee + additionalTotal;
    const less = parseAmount(lessAmount);
    const netPayable = grossPayable - less;
    return {
      academicTotal,
      financialTotal,
      courseFee,
      additionalTotal,
      grossPayable,
      less,
      netPayable,
    };
  }, [courses, particulars, lessAmount]);

  const inWords = useMemo(() => toWords(totals.netPayable), [totals.netPayable]);

  const addCourse = () => {
    setCourses((current) => [
      ...current,
      {
        courseId: "",
        courseTitle: "",
        academicCredit: "3",
        financialCredit: "3",
        registrationDate: toDateTimeLocalValue(new Date()),
        rpRt: "N/M",
        amount: "",
        remarks: "",
      },
    ]);
  };

  const updateCourse = (
    index: number,
    key: keyof CourseInfo,
    value: string
  ) => {
    setCourses((current) =>
      current.map((course, rowIndex) =>
        rowIndex === index ? { ...course, [key]: value } : course
      )
    );
  };

  const removeCourse = (index: number) => {
    setCourses((current) => current.filter((_, rowIndex) => rowIndex !== index));
  };

  const addParticular = () => {
    setParticulars((current) => [...current, { particular: "", amount: "" }]);
  };

  const updateParticular = (
    index: number,
    key: keyof ParticularInfo,
    value: string
  ) => {
    setParticulars((current) =>
      current.map((item, rowIndex) =>
        rowIndex === index ? { ...item, [key]: value } : item
      )
    );
  };

  const removeParticular = (index: number) => {
    setParticulars((current) => current.filter((_, rowIndex) => rowIndex !== index));
  };

  const generatePdf = async () => {
    setIsGenerating(true);

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const marginX = 3;
      const copyGap = 1.8;
      const copyHeight = (pageHeight - marginX * 2 - copyGap) / 2;
      const firstCopyY = marginX;
      const secondCopyY = firstCopyY + copyHeight + copyGap;

      const pdfWithTable = pdf as jsPDF & {
        lastAutoTable?: { finalY: number };
      };

      let logoImage: HTMLImageElement | null = null;
      try {
        logoImage = await loadImageElement("/headerlogo.png");
      } catch {
        logoImage = null;
      }

      const drawLabelValue = (
        labelX: number,
        y: number,
        label: string,
        value: string,
        valueX: number,
        valueMaxX: number
      ) => {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(6.3);
        const labelText = `${label}:`;
        pdf.text(labelText, labelX, y);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(6.3);
        const lines = pdf.splitTextToSize(value || "", valueMaxX - valueX);
        pdf.text(lines, valueX, y);
        return lines.length;
      };

      const drawCopy = (startY: number, copyLabel: string) => {
        const leftX = marginX;
        const rightX = pageWidth - marginX;
        const contentWidth = rightX - leftX;

        if (logoImage) {
          const logoWidth = 11.2;
          const logoHeight = (logoImage.height / logoImage.width) * logoWidth;
          pdf.addImage(
            logoImage,
            "PNG",
            leftX + 1,
            startY + 1,
            logoWidth,
            logoHeight,
            undefined,
            "NONE"
          );
        }

        pdf.setTextColor(0, 0, 0);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10.1);
        pdf.setCharSpace(0.25);
        pdf.text("Registration Payslip", pageWidth / 2, startY + 5.8, {
          align: "center",
        });
        pdf.setCharSpace(0);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10.1);
        pdf.text(`${session} Graduate Programme`, pageWidth / 2, startY + 10.4, {
          align: "center",
        });

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(6.1);
        pdf.text(copyLabel, rightX, startY + 5.2, { align: "right" });

        const infoY = startY + 16.6;
        const infoLineGap = 3.65;
        const leftInfoWidth = 95;
        const rightInfoWidth = 98;
        const rightInfoX = rightX - rightInfoWidth;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(6.3);
        const leftLabelMaxWidth = Math.max(
          pdf.getTextWidth("Student ID:"),
          pdf.getTextWidth("Student Name:"),
          pdf.getTextWidth("Programme:")
        );
        const rightLabelMaxWidth = Math.max(
          pdf.getTextWidth("Payslip:"),
          pdf.getTextWidth("Payslip Generation Date:"),
          pdf.getTextWidth("Student Contact Number:"),
          pdf.getTextWidth("Present Address:")
        );
        const labelValueGap = 1.1;
        const leftValueX = leftX + leftLabelMaxWidth + labelValueGap;
        const rightValueX = rightInfoX + rightLabelMaxWidth + labelValueGap;

        drawLabelValue(
          leftX,
          infoY,
          "Student ID",
          studentId,
          leftValueX,
          leftX + leftInfoWidth
        );
        drawLabelValue(
          leftX,
          infoY + infoLineGap,
          "Student Name",
          studentName,
          leftValueX,
          leftX + leftInfoWidth
        );
        const leftProgramLines = drawLabelValue(
          leftX,
          infoY + infoLineGap * 2,
          "Programme",
          programmeName,
          leftValueX,
          leftX + leftInfoWidth
        );

        drawLabelValue(
          rightInfoX,
          infoY,
          "Payslip",
          payslipId,
          rightValueX,
          rightInfoX + rightInfoWidth
        );
        drawLabelValue(
          rightInfoX,
          infoY + infoLineGap,
          "Payslip Generation Date",
          formatDateForPdf(payslipGenerationDate),
          rightValueX,
          rightInfoX + rightInfoWidth
        );
        drawLabelValue(
          rightInfoX,
          infoY + infoLineGap * 2,
          "Student Contact Number",
          studentContactNumber,
          rightValueX,
          rightInfoX + rightInfoWidth
        );
        const rightAddressLines = drawLabelValue(
          rightInfoX,
          infoY + infoLineGap * 3,
          "Present Address",
          presentAddress,
          rightValueX,
          rightInfoX + rightInfoWidth
        );

        const contentBottomY =
          infoY +
          Math.max(
            infoLineGap * 2 + (leftProgramLines - 1) * 3.5,
            infoLineGap * 3 + (rightAddressLines - 1) * 3.9
          );

        const courseStartY = contentBottomY + 4;
        const courseRows = courses.map((course) => [
          course.courseId || "",
          course.courseTitle || "",
          formatNumber(parseAmount(course.academicCredit)),
          formatNumber(parseAmount(course.financialCredit)),
          formatDateForPdf(course.registrationDate),
          course.rpRt || "",
          formatNumber(parseAmount(course.amount)),
          course.remarks || "",
        ]);

        courseRows.push([
          "Total:",
          "",
          formatNumber(totals.academicTotal),
          formatNumber(totals.financialTotal),
          "",
          "",
          formatNumber(totals.courseFee),
          "",
        ]);

        autoTable(pdf, {
          startY: courseStartY,
          margin: { left: leftX, right: marginX },
          tableWidth: contentWidth,
          theme: "grid",
          head: [
            [
              "Course ID",
              "Course Title",
              "Academic Credits",
              "Financial Credits",
              "Registration Date",
              "RP/RT",
              "Amount (BDT)",
              "Remarks",
            ],
          ],
          body: courseRows,
          styles: {
            font: "helvetica",
            fontSize: 5.6,
            cellPadding: 0.55,
            lineWidth: 0.25,
            lineColor: [0, 0, 0],
            textColor: 0,
            overflow: "hidden",
          },
          headStyles: {
            fillColor: [255, 255, 255],
            fontStyle: "bold",
            halign: "center",
            valign: "middle",
          },
          bodyStyles: {
            valign: "middle",
          },
          columnStyles: {
            0: { cellWidth: 16 },
            1: { cellWidth: 60 },
            2: { cellWidth: 22, halign: "center" },
            3: { cellWidth: 22, halign: "center" },
            4: { cellWidth: 26, halign: "center" },
            5: { cellWidth: 14, halign: "center" },
            6: { cellWidth: 24, halign: "right" },
            7: { cellWidth: 20, halign: "center" },
          },
          didParseCell: (hookData) => {
            if (hookData.row.index === courseRows.length - 1) {
              hookData.cell.styles.fontStyle = "bold";
            }
          },
        });

        const courseTableBottom = pdfWithTable.lastAutoTable?.finalY ?? courseStartY;
        const bottomTableY = courseTableBottom + 1.2;
        const leftTableWidth = 100;
        const tableGap = 2;
        const rightTableX = leftX + leftTableWidth + tableGap;
        const rightTableWidth = contentWidth - leftTableWidth - tableGap;

        const particularsRows = [
          ["Course Fee", formatNumber(totals.courseFee)],
          ...particulars.map((item) => [
            item.particular || "",
            formatNumber(parseAmount(item.amount)),
          ]),
          ["Gross Payable:", formatNumber(totals.grossPayable)],
          ["Less:", formatNumber(totals.less)],
          ["Net Payable:", formatNumber(totals.netPayable)],
          [`In Words: ${inWords}`, ""],
        ];

        autoTable(pdf, {
          startY: bottomTableY,
          margin: { left: leftX },
          tableWidth: leftTableWidth,
          theme: "grid",
          head: [["Particulars", "Amount (BDT)"]],
          body: particularsRows,
          styles: {
            font: "helvetica",
            fontSize: 5.4,
            cellPadding: 0.5,
            lineWidth: 0.25,
            lineColor: [0, 0, 0],
            textColor: 0,
            overflow: "hidden",
          },
          headStyles: {
            fillColor: [255, 255, 255],
            fontStyle: "bold",
            halign: "center",
          },
          columnStyles: {
            0: { cellWidth: 62 },
            1: { cellWidth: 38, halign: "right" },
          },
          didParseCell: (hookData) => {
            const rowIndex = hookData.row.index;
            const isSummaryRow =
              rowIndex >= particularsRows.length - 4 && rowIndex < particularsRows.length - 1;
            const isWordsRow = rowIndex === particularsRows.length - 1;

            if (isSummaryRow) {
              hookData.cell.styles.fontStyle = "bold";
            }
            if (isWordsRow) {
              if (hookData.column.index === 0) {
                hookData.cell.colSpan = 2;
                hookData.cell.styles.fontStyle = "bold";
                hookData.cell.styles.halign = "left";
              } else {
                hookData.cell.styles.cellWidth = 0;
              }
            }
          },
        });

        const particularsBottom = pdfWithTable.lastAutoTable?.finalY ?? bottomTableY;

        const bankRows = [
          ...BANK_ROWS.map(([bankName, accountName, accountNo]) => [
            bankName,
            accountName,
            accountNo,
          ]),
          [
            "Please deposit the net payable amount to any of the above mentioned banks. Please avoid Cheque, PO, Agent Banking, CDM, BEFTN, RTGS, NPSB.",
            "",
            "",
          ],
        ];

        autoTable(pdf, {
          startY: bottomTableY,
          margin: { left: rightTableX, right: marginX },
          tableWidth: rightTableWidth,
          theme: "grid",
          head: [
            [{ content: "Bank Information", colSpan: 3 }],
            ["Bank Name", "A/C Name", "A/C No."],
          ],
          body: bankRows,
          styles: {
            font: "helvetica",
            fontSize: 5.2,
            cellPadding: 0.45,
            lineWidth: 0.25,
            lineColor: [0, 0, 0],
            textColor: 0,
            overflow: "hidden",
          },
          headStyles: {
            fillColor: [255, 255, 255],
            fontStyle: "bold",
            halign: "center",
          },
          columnStyles: {
            0: { cellWidth: 39 },
            1: { cellWidth: 35 },
            2: { cellWidth: 28 },
          },
          didParseCell: (hookData) => {
            const lastRowIndex = bankRows.length - 1;
            if (hookData.row.index === lastRowIndex) {
              if (hookData.column.index === 0) {
                hookData.cell.colSpan = 3;
                hookData.cell.styles.fontStyle = "bold";
                hookData.cell.styles.halign = "center";
              } else {
                hookData.cell.styles.cellWidth = 0;
              }
            }
          },
        });

        const bankBottom = pdfWithTable.lastAutoTable?.finalY ?? bottomTableY;
        const tableBottom = Math.max(particularsBottom, bankBottom);
        const availableTop = tableBottom + 2.5;
        const availableBottom = startY + copyHeight - 2.5;
        const centeredMidY = (availableTop + availableBottom) / 2;
        const deadlineY = centeredMidY - 1.4;
        const signLineY = centeredMidY + 1.4;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10.1);
        pdf.text(`Deadline: ${deadline}`, pageWidth / 2, deadlineY, {
          align: "center",
        });

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(6.0);
        const leftLabelOne = "Depositor's Signature";
        const leftLabelTwo = "Depositor's Mobile Number:";
        const rightLabel = "Signature & Seal of Bank Authority";
        const leftLineLength =
          Math.max(pdf.getTextWidth(leftLabelOne), pdf.getTextWidth(leftLabelTwo)) + 6;
        const rightLineLength = pdf.getTextWidth(rightLabel) + 6;

        pdf.setLineWidth(0.25);
        pdf.line(leftX, signLineY, leftX + leftLineLength, signLineY);
        pdf.line(rightX - rightLineLength, signLineY, rightX, signLineY);

        pdf.text(leftLabelOne, leftX, signLineY + 3.4);
        pdf.text(leftLabelTwo, leftX, signLineY + 6.8);
        pdf.text(rightLabel, rightX, signLineY + 3.4, {
          align: "right",
        });
      };

      drawCopy(firstCopyY, "Student Copy");

      pdf.setLineDashPattern([0.6, 0.8], 0);
      pdf.line(
        marginX,
        firstCopyY + copyHeight + copyGap / 2,
        pageWidth - marginX,
        firstCopyY + copyHeight + copyGap / 2
      );
      pdf.setLineDashPattern([], 0);

      drawCopy(secondCopyY, "Bank Copy");

      const safeStudentId = studentId.trim() || "student";
      pdf.save(`registration-payslip-${safeStudentId}.pdf`);
    } finally {
      setIsGenerating(false);
    }
  };

  const renderPayslipCopy = (copyLabel: string) => (
    <div className="copy-section-content">
      <div className="payslip-header">
        <Image
          src="/headerlogo.png"
          alt="BRAC University"
          width={44}
          height={44}
          priority
          unoptimized
        />
        <div className="header-title-wrap">
          <h3>Registration Payslip</h3>
          <p>{session} Graduate Programme</p>
        </div>
        <span className="copy-tag">{copyLabel}</span>
      </div>

      <div className="basic-block">
        <div className="basic-left">
          <p>
            <strong>Student ID:</strong> {studentId}
          </p>
          <p>
            <strong>Student Name:</strong> {studentName}
          </p>
          <p>
            <strong>Programme:</strong> {programmeName}
          </p>
        </div>
        <div className="basic-right">
          <p>
            <strong>Payslip:</strong> {payslipId}
          </p>
          <p>
            <strong>Payslip Generation Date:</strong>{" "}
            {formatDateForPdf(payslipGenerationDate)}
          </p>
          <p>
            <strong>Student Contact Number:</strong> {studentContactNumber}
          </p>
          <p>
            <strong>Present Address:</strong> {presentAddress}
          </p>
        </div>
      </div>

      <table className="grid-table course-table">
        <thead>
          <tr>
            <th>Course ID</th>
            <th>Course Title</th>
            <th>Academic Credits</th>
            <th>Financial Credits</th>
            <th>Registration Date</th>
            <th>RP/RT</th>
            <th>Amount (BDT)</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course, index) => (
            <tr key={`${copyLabel}-course-pdf-${index}`}>
              <td>{course.courseId}</td>
              <td>{course.courseTitle}</td>
              <td className="center-cell">
                {formatNumber(parseAmount(course.academicCredit))}
              </td>
              <td className="center-cell">
                {formatNumber(parseAmount(course.financialCredit))}
              </td>
              <td>{formatDateForPdf(course.registrationDate)}</td>
              <td className="center-cell">{course.rpRt}</td>
              <td className="right-cell">
                {formatNumber(parseAmount(course.amount))}
              </td>
              <td>{course.remarks}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={2}>
              <strong>Total:</strong>
            </td>
            <td className="center-cell">
              <strong>{formatNumber(totals.academicTotal)}</strong>
            </td>
            <td className="center-cell">
              <strong>{formatNumber(totals.financialTotal)}</strong>
            </td>
            <td colSpan={2}></td>
            <td className="right-cell">
              <strong>{formatNumber(totals.courseFee)}</strong>
            </td>
            <td></td>
          </tr>
        </tbody>
      </table>

      <div className="bottom-grid">
        <table className="grid-table">
          <thead>
            <tr>
              <th>Particulars</th>
              <th>Amount (BDT)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Course Fee</td>
              <td className="right-cell">{formatNumber(totals.courseFee)}</td>
            </tr>
            {particulars.map((item, index) => (
              <tr key={`${copyLabel}-particular-pdf-${index}`}>
                <td>{item.particular}</td>
                <td className="right-cell">
                  {formatNumber(parseAmount(item.amount))}
                </td>
              </tr>
            ))}
            <tr>
              <td>
                <strong>Gross Payable:</strong>
              </td>
              <td className="right-cell">
                <strong>{formatNumber(totals.grossPayable)}</strong>
              </td>
            </tr>
            <tr>
              <td>
                <strong>Less:</strong>
              </td>
              <td className="right-cell">{formatNumber(totals.less)}</td>
            </tr>
            <tr>
              <td>
                <strong>Net Payable:</strong>
              </td>
              <td className="right-cell">
                <strong>{formatNumber(totals.netPayable)}</strong>
              </td>
            </tr>
            <tr>
              <td colSpan={2}>
                <strong>In Words: {inWords}</strong>
              </td>
            </tr>
          </tbody>
        </table>

        <table className="grid-table">
          <thead>
            <tr>
              <th colSpan={3}>Bank Information</th>
            </tr>
            <tr>
              <th>Bank Name</th>
              <th>A/C Name</th>
              <th>A/C No.</th>
            </tr>
          </thead>
          <tbody>
            {BANK_ROWS.map(([bankName, accountName, accountNo]) => (
              <tr key={`${copyLabel}-${accountNo}`}>
                <td>{bankName}</td>
                <td>{accountName}</td>
                <td>{accountNo}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={3} className="center-cell">
                <strong>
                  Please deposit the net payable amount to any of the above
                  mentioned banks. Please avoid Cheque, PO, Agent Banking, CDM,
                  BEFTN, RTGS, NPSB.
                </strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="copy-footer">
        <div className="deadline-row">
          <strong>Deadline: {deadline}</strong>
        </div>

        <div className="sign-row">
          <div>
            <div className="sign-line"></div>
            <p>
              <strong>Depositor&apos;s Signature</strong>
            </p>
            <p>
              <strong>Depositor&apos;s Mobile Number:</strong>
            </p>
          </div>
          <div className="bank-sign">
            <div className="sign-line"></div>
            <p>
              <strong>Signature &amp; Seal of Bank Authority</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-shell">
      <section className="form-card">
        <h1>BRAC Registration Payslip Generator</h1>
        <p>
          Fill the fields and click <strong>Generate PDF</strong>. The output
          follows the full A4 layout (Student Copy + Bank Copy) from your
          sample.
        </p>

        <div className="form-section">
          <h2>Basic Info</h2>
          <div className="field-grid">
            <label>
              Session/Semester
              <input value={session} onChange={(e) => setSession(e.target.value)} />
            </label>
            <label>
              Student ID
              <input
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              />
            </label>
            <label>
              Student Name
              <input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
              />
            </label>
            <label>
              Programme Name
              <input
                value={programmeName}
                onChange={(e) => setProgrammeName(e.target.value)}
              />
            </label>
            <label>
              Payslip ID
              <input
                value={payslipId}
                onChange={(e) => setPayslipId(e.target.value)}
              />
            </label>
            <label>
              Payslip Generation Date
              <input
                type="datetime-local"
                value={payslipGenerationDate}
                onChange={(e) => setPayslipGenerationDate(e.target.value)}
              />
            </label>
            <label>
              Student Contact Number
              <input
                value={studentContactNumber}
                onChange={(e) => setStudentContactNumber(e.target.value)}
              />
            </label>
            <label>
              Deadline
              <input
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="17 February 2026"
              />
            </label>
            <label className="span-2">
              Present Address
              <textarea
                value={presentAddress}
                onChange={(e) => setPresentAddress(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="form-section">
          <div className="section-title-row">
            <h2>Course Info</h2>
            <button type="button" onClick={addCourse}>
              + Add Course
            </button>
          </div>
          {courses.map((course, index) => (
            <div key={`course-${index}`} className="row-card">
              <div className="field-grid">
                <label>
                  Course ID
                  <input
                    value={course.courseId}
                    onChange={(e) =>
                      updateCourse(index, "courseId", e.target.value)
                    }
                  />
                </label>
                <label>
                  Course Title
                  <input
                    value={course.courseTitle}
                    onChange={(e) =>
                      updateCourse(index, "courseTitle", e.target.value)
                    }
                  />
                </label>
                <label>
                  Academic Credit
                  <input
                    type="number"
                    value={course.academicCredit}
                    onChange={(e) =>
                      updateCourse(index, "academicCredit", e.target.value)
                    }
                  />
                </label>
                <label>
                  Financial Credit
                  <input
                    type="number"
                    value={course.financialCredit}
                    onChange={(e) =>
                      updateCourse(index, "financialCredit", e.target.value)
                    }
                  />
                </label>
                <label>
                  Registration Date
                  <input
                    type="datetime-local"
                    value={course.registrationDate}
                    onChange={(e) =>
                      updateCourse(index, "registrationDate", e.target.value)
                    }
                  />
                </label>
                <label>
                  RP/RT
                  <input
                    value={course.rpRt}
                    onChange={(e) => updateCourse(index, "rpRt", e.target.value)}
                  />
                </label>
                <label>
                  Amount (BDT)
                  <input
                    type="number"
                    value={course.amount}
                    onChange={(e) => updateCourse(index, "amount", e.target.value)}
                  />
                </label>
                <label>
                  Remarks
                  <input
                    value={course.remarks}
                    onChange={(e) =>
                      updateCourse(index, "remarks", e.target.value)
                    }
                  />
                </label>
              </div>
              {courses.length > 1 && (
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() => removeCourse(index)}
                >
                  Remove Course
                </button>
              )}
            </div>
          ))}
          <p className="running-total">
            Running Total: Academic Credit {formatNumber(totals.academicTotal)} |{" "}
            Financial Credit {formatNumber(totals.financialTotal)} | Amount BDT{" "}
            {formatNumber(totals.courseFee)}
          </p>
        </div>

        <div className="form-section">
          <div className="section-title-row">
            <h2>Additional Particulars</h2>
            <button type="button" onClick={addParticular}>
              + Add Particular
            </button>
          </div>
          {particulars.map((item, index) => (
            <div key={`part-${index}`} className="particular-row">
              <input
                placeholder="Particular name"
                value={item.particular}
                onChange={(e) =>
                  updateParticular(index, "particular", e.target.value)
                }
              />
              <input
                type="number"
                placeholder="Amount"
                value={item.amount}
                onChange={(e) => updateParticular(index, "amount", e.target.value)}
              />
              <button type="button" onClick={() => removeParticular(index)}>
                Remove
              </button>
            </div>
          ))}
          <div className="field-grid">
            <label>
              Less / Discount
              <input
                type="number"
                value={lessAmount}
                onChange={(e) => setLessAmount(e.target.value)}
              />
            </label>
          </div>
          <p className="running-total">
            Gross: BDT {formatNumber(totals.grossPayable)} | Net: BDT{" "}
            {formatNumber(totals.netPayable)}
          </p>
        </div>

        <button
          type="button"
          className="generate-btn"
          onClick={generatePdf}
          disabled={isGenerating}
        >
          {isGenerating ? "Generating..." : "Generate PDF"}
        </button>
      </section>

      <section className="preview-panel">
        <h2>PDF Preview (A4)</h2>
        <div ref={previewRef} className="payslip-sheet">
          <div className="copy-section">{renderPayslipCopy("Student Copy")}</div>
          <div className="copy-separator"></div>
          <div className="copy-section">
            {renderPayslipCopy("Bank Copy")}
          </div>
        </div>
      </section>
    </div>
  );
}
