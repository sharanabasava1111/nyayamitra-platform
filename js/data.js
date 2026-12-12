/**
 * NyayaMitra — Pre-populated Realistic Indian Legal Dataset
 * Includes BNS/BNSS 2023 mappings, Bar Council Advocates, Startup/Corporate Law,
 * Escrow Milestones, Jargon Translator Summaries, and Karnataka/Telangana/Delhi Stations.
 */

export const LAWYERS = [
  {
    id: "adv-1",
    name: "Adv. Kavya Deshmukh",
    avatar: "./assets/advocate-1.jpg",
    barId: "KAR/1234/2022",
    specialization: "Criminal",
    languages: ["Kannada", "English", "Hindi"],
    experience: 6,
    rating: 4.9,
    reviews: 84,
    city: "Bengaluru",
    court: "High Court of Karnataka",
    fee: "₹1,500",
    feeNum: 1500,
    discoveryFee: "Free (15 min)",
    proBono: true,
    verified: true,
    slots: ["10:00 AM", "11:30 AM", "03:00 PM", "05:30 PM"]
  },
  {
    id: "adv-2",
    name: "Adv. Raghavendra Rao",
    avatar: "./assets/advocate-2.jpg",
    barId: "TS/0892/2016",
    specialization: "Property",
    languages: ["Telugu", "English", "Hindi"],
    experience: 10,
    rating: 4.8,
    reviews: 129,
    city: "Hyderabad",
    court: "Telangana High Court",
    fee: "₹2,000",
    feeNum: 2000,
    discoveryFee: "Free (15 min)",
    proBono: false,
    verified: true,
    slots: ["10:30 AM", "02:00 PM", "04:30 PM"]
  },
  {
    id: "adv-3",
    name: "Adv. Meenakshi Iyer",
    avatar: "./assets/advocate-3.jpg",
    barId: "DL/4421/2018",
    specialization: "Startup Law",
    languages: ["English", "Hindi", "Kannada"],
    experience: 8,
    rating: 4.9,
    reviews: 97,
    city: "Bengaluru",
    court: "High Court of Karnataka & NCLT",
    fee: "₹2,500",
    feeNum: 2500,
    discoveryFee: "₹499 (15 min)",
    proBono: false,
    verified: true,
    slots: ["11:00 AM", "01:30 PM", "04:00 PM", "06:00 PM"]
  },
  {
    id: "adv-4",
    name: "Adv. Siddharth Gowda",
    avatar: "./assets/advocate-2.jpg",
    barId: "KAR/3109/2015",
    specialization: "Family",
    languages: ["Kannada", "Telugu", "English"],
    experience: 11,
    rating: 4.7,
    reviews: 76,
    city: "Mysuru",
    court: "District & Sessions Court, Mysuru",
    fee: "₹1,200",
    feeNum: 1200,
    discoveryFee: "Free (15 min)",
    proBono: true,
    verified: true,
    slots: ["09:30 AM", "12:00 PM", "03:30 PM"]
  },
  {
    id: "adv-5",
    name: "Adv. Ananya Sharma",
    avatar: "./assets/advocate-1.jpg",
    barId: "DL/2091/2020",
    specialization: "Corporate",
    languages: ["Hindi", "English"],
    experience: 5,
    rating: 4.8,
    reviews: 62,
    city: "New Delhi",
    court: "Delhi High Court & NCLT",
    fee: "₹1,800",
    feeNum: 1800,
    discoveryFee: "Free (15 min)",
    proBono: false,
    verified: true,
    slots: ["10:00 AM", "02:30 PM", "05:00 PM"]
  },
  {
    id: "adv-6",
    name: "Adv. Venkatesh Reddy",
    avatar: "./assets/advocate-2.jpg",
    barId: "TS/1744/2017",
    specialization: "Cybercrime",
    languages: ["Telugu", "Hindi", "English"],
    experience: 9,
    rating: 4.9,
    reviews: 112,
    city: "Hyderabad",
    court: "City Civil & Criminal Court, Nampally",
    fee: "₹900",
    feeNum: 900,
    discoveryFee: "Free (15 min)",
    proBono: true,
    verified: true,
    slots: ["10:00 AM", "12:30 PM", "04:00 PM"]
  }
];

export const AI_LEGAL_GUIDES = {
  Cybercrime: {
    domain: "Cybercrime & Digital Fraud",
    recommendedLawyerId: "adv-6",
    sections: "BNS Sec. 318(4) (Cheating), IT Act Sec. 66C & 66D (Identity Theft & Impersonation)",
    rights: [
      "Immediate right to freeze fraudulent bank transfers by calling 1930 or reporting on cybercrime.gov.in.",
      "Right to e-FIR registration without visiting the station physically (BNSS Sec. 173).",
      "Right to privacy and protection of electronic evidence under Bharatiya Sakshya Adhiniyam (BSA) Sec. 63."
    ],
    documents: [
      "Screenshots of fraudulent chats, UPI IDs, or phishing URLs",
      "Bank statement highlighting unauthorized transactions & UTR numbers",
      "1930 Cyber Helpline acknowledgement number"
    ]
  },
  Criminal: {
    domain: "Criminal Defense & Police Notices",
    recommendedLawyerId: "adv-1",
    sections: "BNS Sec. 115 (Voluntarily causing hurt), BNSS Sec. 173 (Zero FIR), BNSS Sec. 35(3) (Notice before arrest)",
    rights: [
      "Right to file a Zero FIR at any police station regardless of jurisdiction (BNSS Sec. 173).",
      "Right to receive a free copy of the FIR immediately upon registration.",
      "For offenses punishable under 7 years, police must issue a BNSS Sec. 35(3) notice before arrest."
    ],
    documents: [
      "Written complaint detailing date, time, location, and sequence of events",
      "Aadhaar / Government Photo ID",
      "Copy of BNSS 35(3) notice or MLC medical report (if applicable)"
    ]
  },
  Property: {
    domain: "Property & Real Estate Disputes",
    recommendedLawyerId: "adv-2",
    sections: "BNS Sec. 329 (Criminal Trespass), Transfer of Property Act, Registration Act 1908",
    rights: [
      "No dispossession without due process of law; forcible eviction is actionable.",
      "Right to seek an urgent temporary injunction (Order 39 Rule 1 & 2 CPC) to freeze disputed sale/construction.",
      "Right to verify Encumbrance Certificate (EC) and Khata/Patta records."
    ],
    documents: [
      "Registered Sale Deed / Title Deed / Rental Agreement",
      "Encumbrance Certificate (EC) for the last 15–30 years",
      "RTC / Pahani / Khata Extract & Tax Paid Receipts"
    ]
  },
  Family: {
    domain: "Family, Maintenance & Mediation",
    recommendedLawyerId: "adv-4",
    sections: "BNSS Sec. 144 (Maintenance), Protection of Women from Domestic Violence Act 2005, Hindu Marriage Act",
    rights: [
      "Right to claim interim and permanent maintenance under BNSS Sec. 144.",
      "Right to residence and protection orders in cases of domestic violence.",
      "Right to free legal aid through District Legal Services Authority (DLSA)."
    ],
    documents: [
      "Marriage Certificate & Address Proof",
      "Bank statements / Salary slips",
      "Birth certificates of children (if custody/maintenance)"
    ]
  },
  "Startup Law": {
    domain: "Startup Law, NDAs & Founder Equity",
    recommendedLawyerId: "adv-3",
    sections: "Indian Contract Act 1872 (Sec. 27), Companies Act 2013, DPIIT Startup Norms",
    rights: [
      "Right to protect proprietary IP and source code via enforceable Mutual NDAs and IP Assignment deeds.",
      "Right to structure founder vesting schedules (4-year vesting, 1-year cliff) cleanly.",
      "Non-compete clauses post-employment are generally void in India under Sec. 27, but confidentiality holds."
    ],
    documents: [
      "Certificate of Incorporation / DPIIT Recognition",
      "Term Sheet / Co-founder Agreement / Cap Table",
      "Draft NDA or Contractor IP Assignment Agreement"
    ]
  },
  Corporate: {
    domain: "Corporate & Commercial Contracts",
    recommendedLawyerId: "adv-5",
    sections: "Indian Contract Act 1872, Arbitration & Conciliation Act 1996, MSME Samadhaan",
    rights: [
      "Right to recover delayed B2B payments within 45 days under MSMED Act with compound interest.",
      "Right to invoke arbitration or commercial mediation before litigation.",
      "Right to limit liability and define clear termination/indemnity caps."
    ],
    documents: [
      "Master Service Agreement (MSA) / Vendor Contract",
      "Unpaid Invoices & Delivery Acknowledgements",
      "Email correspondence or Statutory Demand Notice"
    ]
  }
};

export const CASE_STAGES = ["Consultation", "Drafting", "Filing", "Hearing", "Closed"];

export const INITIAL_CLIENT_CASES = [
  {
    id: "NM-2026-409",
    title: "UPI Phishing & Unauthorized Debit Recovery",
    category: "Cybercrime",
    station: "CEN Crime Police Station, Indiranagar (Bengaluru)",
    firNumber: "FIR #0184/2026",
    assignedLawyer: "Adv. Venkatesh Reddy",
    nextHearing: "18 Dec 2026",
    currentStep: 3, // 1: Consultation, 2: Drafting, 3: Filing, 4: Hearing, 5: Closed
    steps: [...CASE_STAGES],
    notes: "Bank lien marked on ₹64,500. BSA Sec. 63 certificate filed before Magistrate.",
    billingType: "Fixed Fee",
    totalFee: 15000,
    milestones: [
      { id: "m1", title: "Consultation & Triage", amount: 1500, status: "Paid" },
      { id: "m2", title: "Drafting Complaint & BSA Sec. 63", amount: 4500, status: "Paid" },
      { id: "m3", title: "Magistrate Filing & Bank Lien", amount: 5000, status: "Unlocked" },
      { id: "m4", title: "Final Hearing & Recovery", amount: 4000, status: "Locked" }
    ]
  },
  {
    id: "NM-2026-518",
    title: "SaaS Co-Founder IP Assignment & Seed NDA",
    category: "Startup Law",
    station: "NCLT / Commercial Bench, Bengaluru",
    firNumber: "MATTER #518/2026",
    assignedLawyer: "Adv. Meenakshi Iyer",
    nextHearing: "22 Dec 2026",
    currentStep: 2,
    steps: [...CASE_STAGES],
    notes: "Mutual NDA drafted; awaiting founder review on 1-year cliff vesting schedule.",
    billingType: "Fixed + Hourly",
    totalFee: 18000,
    milestones: [
      { id: "m1", title: "15-Min Discovery + Strategy Call", amount: 2500, status: "Paid" },
      { id: "m2", title: "NDA & IP Assignment Drafting", amount: 7500, status: "Unlocked" },
      { id: "m3", title: "ROC / Stamp Duty Filing", amount: 5000, status: "Locked" },
      { id: "m4", title: "Closing & Sign-off", amount: 3000, status: "Locked" }
    ]
  }
];

export const INITIAL_DOCUMENTS = [
  {
    id: "doc-1",
    caseId: "NM-2026-409",
    name: "FIR_Copy_0184_2026.pdf",
    tag: "Court Notice",
    status: "Verified",
    uploadedBy: "Advocate",
    uploadedAt: "04 Dec 2026",
    size: "1.2 MB",
    legalText: "Whereas information has been laid before the Officer-in-Charge under Sec. 173 BNSS alleging commission of cognizable offence u/s 318(4) BNS r/w Sec. 66D IT Act against unknown accused persons for fraudulent inducement via electronic communication...",
    summaryBullets: {
      keyDates: [
        "04 Dec 2026 — FIR #0184/2026 officially registered at Indiranagar CEN PS.",
        "18 Dec 2026 — Next Magistrate review for bank account defreeze / lien release."
      ],
      obligations: [
        "Submit certified bank statement & UTR numbers to the Investigating Officer within 7 days.",
        "Sign the BSA Sec. 63 electronic evidence certificate prepared by your advocate."
      ],
      redFlags: [
        "Do NOT delete original SMS/WhatsApp phishing logs; tampering invalidates electronic evidence."
      ]
    }
  },
  {
    id: "doc-2",
    caseId: "NM-2026-518",
    name: "Vendor_SaaS_Service_Agreement_v2.pdf",
    tag: "Agreement",
    status: "Pending Review",
    uploadedBy: "Client",
    uploadedAt: "08 Dec 2026",
    size: "890 KB",
    legalText: "Notwithstanding anything contained in Clause 9.2, the Receiving Party shall indemnify and hold harmless the Disclosing Party in perpetuity without cap, and any dispute shall be subject to exclusive arbitration in Singapore...",
    summaryBullets: {
      keyDates: [
        "15 Dec 2026 — Target execution date before investor due diligence.",
        "30-day notice period required for termination for convenience."
      ],
      obligations: [
        "Maintain strict confidentiality of source code and customer lists for 3 years post-termination.",
        "Deliver milestone source code within 10 business days of invoice settlement."
      ],
      redFlags: [
        "Uncapped perpetual indemnity in Clause 9.2 exposes founders to unlimited personal liability.",
        "Foreign arbitration seat (Singapore) will make small disputes prohibitively expensive — negotiate Bengaluru seat."
      ]
    }
  },
  {
    id: "doc-3",
    caseId: "NM-2026-409",
    name: "Aadhaar_ID_Proof_Masked.png",
    tag: "ID Proof",
    status: "Verified",
    uploadedBy: "Client",
    uploadedAt: "03 Dec 2026",
    size: "420 KB",
    legalText: "Masked Aadhaar identity verification document submitted for Vakalatnama execution.",
    summaryBullets: {
      keyDates: ["Verified on 03 Dec 2026 by Adv. Venkatesh Reddy."],
      obligations: ["No further action needed."],
      redFlags: ["None — properly masked for privacy compliance."]
    }
  }
];

export const INITIAL_LAWYER_REQUESTS = [
  {
    id: "req-101",
    clientName: "Suresh Kulkarni",
    city: "Bengaluru",
    language: "Kannada",
    category: "Property",
    callType: "Full Consultation (45 min)",
    slot: "12 Dec 2026 • 11:30 AM",
    brief: "Neighbor encroached 4 feet of residential site boundary in JP Nagar; need urgent injunction notice.",
    submittedAt: "2 hours ago",
    status: "Pending"
  },
  {
    id: "req-102",
    clientName: "Lakshmi Narayana",
    city: "Hyderabad",
    language: "Telugu",
    category: "Criminal",
    callType: "15-Min Discovery Call",
    slot: "12 Dec 2026 • 03:00 PM",
    brief: "Received BNSS Sec. 35(3) notice in a commercial dispute; seeking representation at Banjara Hills PS.",
    submittedAt: "5 hours ago",
    status: "Pending"
  },
  {
    id: "req-103",
    clientName: "Priya Verma",
    city: "Bengaluru",
    language: "English",
    category: "Startup Law",
    callType: "Full Consultation (45 min)",
    slot: "11 Dec 2026 • 04:00 PM",
    brief: "Need review of Co-Founder Mutual NDA and IP Assignment before seed round.",
    submittedAt: "Yesterday",
    status: "Accepted"
  }
];

export const INITIAL_LAWYER_CASES = [
  {
    id: "NM-2026-409",
    title: "Arjun Hegde — UPI Phishing & Debit Recovery",
    court: "ACMM Court, Bengaluru",
    section: "BNS Sec. 318(4) / IT Act 66D",
    currentStep: 3,
    steps: [...CASE_STAGES],
    nextDate: "18 Dec 2026",
    notes: "Bank lien marked on ₹64,500. BSA Sec. 63 certificate filed before Magistrate."
  },
  {
    id: "NM-2026-518",
    title: "SaaS Co-Founder IP Assignment & Seed NDA",
    court: "NCLT / Commercial Bench, Bengaluru",
    section: "Indian Contract Act Sec. 27",
    currentStep: 2,
    steps: [...CASE_STAGES],
    nextDate: "22 Dec 2026",
    notes: "Mutual NDA drafted; awaiting founder review on 1-year cliff vesting schedule."
  },
  {
    id: "LC-403",
    title: "Rohan Mehta vs. Nidhi Mehta",
    court: "Family Court, Saket, New Delhi",
    section: "BNSS Sec. 144",
    currentStep: 4,
    steps: [...CASE_STAGES],
    nextDate: "24 Dec 2026",
    notes: "Draft joint consent terms for mediation session."
  }
];

export const HEARINGS_CAUSE_LIST = [
  {
    date: "14 Dec 2026",
    time: "10:30 AM",
    caseTitle: "State of Karnataka vs. Mahesh R.",
    court: "5th ACMM Court, Bengaluru",
    purpose: "Bail Arguments",
    priority: "High"
  },
  {
    date: "18 Dec 2026",
    time: "02:15 PM",
    caseTitle: "Arjun Hegde — UPI Phishing Recovery",
    court: "ACMM Court, Bengaluru",
    purpose: "Account Defreeze Order",
    priority: "High"
  },
  {
    date: "22 Dec 2026",
    time: "11:00 AM",
    caseTitle: "SaaS Co-Founder IP & Seed NDA",
    court: "Commercial Bench, Bengaluru",
    purpose: "Agreement Sign-Off",
    priority: "Medium"
  },
  {
    date: "24 Dec 2026",
    time: "03:00 PM",
    caseTitle: "Mehta Mediation Matter",
    court: "Saket Mediation Centre, Delhi",
    purpose: "Consent Terms",
    priority: "Low"
  }
];

export const INITIAL_POLICE_FIRS = [
  {
    firNo: "KA-IND-0184/2026",
    station: "Indiranagar PS, Bengaluru",
    complainant: "Arjun Hegde",
    offense: "BNS Sec. 318(4) & IT Act 66D (UPI Fraud)",
    io: "PSI Rajeshwari K.",
    status: "FIR Registered",
    advocateLinked: "Adv. Venkatesh Reddy (TS/1744/2017)"
  },
  {
    firNo: "TS-BH-0097/2026",
    station: "Banjara Hills PS, Hyderabad",
    complainant: "Kiran Kumar",
    offense: "BNS Sec. 115(2) & 351 (Hurt & Criminal Intimidation)",
    io: "SI Srinivasulu M.",
    status: "Preliminary Inquiry",
    advocateLinked: "Adv. Kavya Deshmukh (KAR/1234/2022)"
  },
  {
    firNo: "DL-SKT-0412/2026",
    station: "Saket PS, New Delhi",
    complainant: "Neha Malhotra",
    offense: "BNS Sec. 303(2) (Theft of Vehicle)",
    io: "ASI Vikram Singh",
    status: "Chargesheet Filed",
    advocateLinked: "Legal Aid Assigned (DLSA)"
  },
  {
    firNo: "KA-MYS-0221/2026",
    station: "Vijayanagar PS, Mysuru",
    complainant: "Deepak Gowda",
    offense: "BNS Sec. 329(3) (House Trespass)",
    io: "PSI Manjunath B.",
    status: "FIR Registered",
    advocateLinked: "Pending"
  }
];

export const BNS_REFERENCE_LIST = [
  {
    section: "BNS Sec. 103(1)",
    offense: "Punishment for Murder",
    cognizable: "Cognizable",
    bailable: "Non-Bailable",
    checklist: [
      "Mandatory Scene-of-Crime Forensic Videography (BNSS Sec. 176(3))",
      "Inquest Report & Post-Mortem requisition (BNSS Sec. 194)",
      "Produce accused before Magistrate within 24 hours (BNSS Sec. 58)"
    ]
  },
  {
    section: "BNS Sec. 115(2)",
    offense: "Voluntarily Causing Hurt",
    cognizable: "Non-Cognizable",
    bailable: "Bailable",
    checklist: [
      "Record NCR / Preliminary Inquiry if cognizable element suspected",
      "Refer injured to Government Hospital for MLC",
      "Issue BNSS Sec. 35(3) notice; no routine arrest"
    ]
  },
  {
    section: "BNS Sec. 303(2)",
    offense: "Theft",
    cognizable: "Cognizable",
    bailable: "Non-Bailable",
    checklist: [
      "Register e-FIR / Zero FIR immediately (BNSS Sec. 173)",
      "Prepare Seizure Memo with audio-video recording (BNSS Sec. 105)",
      "Check BNSS Sec. 35(3) notice applicability if punishment <= 3 years"
    ]
  },
  {
    section: "BNS Sec. 318(4)",
    offense: "Cheating & Dishonestly Inducing Delivery of Property",
    cognizable: "Cognizable",
    bailable: "Non-Bailable",
    checklist: [
      "Issue BNSS Sec. 35(3) notice before arrest (offense <= 7 years)",
      "Preserve digital/bank records with BSA Sec. 63 certificate",
      "Inform accused of grounds of arrest & right to advocate (BNSS Sec. 47 & 38)"
    ]
  },
  {
    section: "BNS Sec. 329(3)",
    offense: "Criminal Trespass / House-Trespass",
    cognizable: "Cognizable",
    bailable: "Bailable",
    checklist: [
      "Conduct spot mahazar with two independent witnesses",
      "Verify property title/possession documents",
      "Issue BNSS Sec. 35(3) appearance notice"
    ]
  }
];

export const INITIAL_NOTICE_LOG = [
  {
    id: "NTC-881",
    recipient: "Mahesh R. (Accused)",
    firNo: "KA-IND-0184/2026",
    section: "BNSS Sec. 35(3)",
    advocate: "Adv. Kavya Deshmukh (KAR/1234/2022)",
    dateIssued: "09 Dec 2026",
    status: "Acknowledged"
  },
  {
    id: "NTC-882",
    recipient: "Ramesh Babu (Witness)",
    firNo: "TS-BH-0097/2026",
    section: "BNSS Sec. 179",
    advocate: "Self / No Counsel",
    dateIssued: "10 Dec 2026",
    status: "Served Digitally"
  }
];

export const INITIAL_CONTRACTS = [
  {
    id: "CTR-201",
    type: "Mutual NDA",
    partyA: "Arjun Hegde (KisanAI Labs)",
    partyB: "Rohan Verma (Seed Advisor)",
    effectiveDate: "15 Dec 2026",
    term: "2 Years",
    jurisdiction: "Bengaluru, Karnataka",
    status: "Pending Lawyer Sign-Off",
    assignedLawyer: "Adv. Meenakshi Iyer",
    content: ""
  }
];
