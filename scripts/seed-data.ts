// Demo team for Crystal People (Lite).
//
// Review months are relative to the month the seed runs (0 = current month,
// -1 = last month, …) so the demo always has six months of history and a
// partially completed current review cycle. Comments deliberately avoid
// calendar-specific events for the same reason.

export interface SeedReview {
  /** Months relative to the current month (0 = this month). */
  offset: number;
  scores: [outputQuality: number, attendance: number, teamwork: number];
  comment: string;
}

export interface SeedEmployee {
  /** Login is `${login}@crystalpeople.demo` (see shared/demo.ts). */
  login: string;
  name: string;
  designation: string;
  department: string;
  /** Absolute date, or months before the current month plus a day of month. */
  joinedOn: string | { monthsAgo: number; day: number };
  reviews: SeedReview[];
}

const r = (offset: number, oq: number, att: number, tw: number, comment: string): SeedReview => ({
  offset,
  scores: [oq, att, tw],
  comment,
});

export const MANAGER = {
  login: 'meera',
  name: 'Meera Iyer',
  title: 'Head of Operations',
};

export const EMPLOYEES: SeedEmployee[] = [
  {
    login: 'aarav',
    name: 'Aarav Sharma',
    designation: 'Cold Storage Supervisor',
    department: 'Warehousing',
    joinedOn: '2023-04-10',
    reviews: [
      r(-6, 4, 5, 4, 'You ran the chamber 3 audit cleanly and your shift handovers are consistently thorough. Keep documenting temperature excursions the way you did on the night shift; it saved QA a lot of back-and-forth.'),
      r(-5, 5, 5, 4, 'Excellent month. Zero stock discrepancies across your zones and every pallet-location mismatch was closed within the same shift. Next step: delegate the daily cycle counts so you have time for process improvements.'),
      r(-4, 4, 5, 5, 'You trained two new loaders on FEFO picking without being asked and both now work independently. Output was solid, though two putaway reports went in a day late.'),
      r(-3, 5, 5, 5, 'Outstanding all round. Your reorganisation of the frozen aisle cut average pick time and the team adopted it quickly because you walked everyone through it. Attendance perfect again.'),
      r(-2, 4, 5, 5, 'Another dependable month. Reports were accurate, but the SOP for the new racking is still in draft, so please get it reviewed with QA. Your support during the audit was appreciated by the whole floor.'),
      r(-1, 5, 5, 4, 'The racking SOP is published and already in use. Teamwork is still a strength, though I would like you to loop in dispatch earlier when chamber capacity is getting tight.'),
      r(0, 5, 5, 5, 'You flagged the chamber capacity squeeze to dispatch three days ahead, which avoided a costly overflow. Quality and attendance remain exemplary. Next month let us agree a stretch goal around cold-room energy usage.'),
    ],
  },
  {
    login: 'priya',
    name: 'Priya Nair',
    designation: 'Logistics Coordinator',
    department: 'Fleet & Logistics',
    joinedOn: '2025-08-18',
    reviews: [
      r(-6, 3, 2, 3, 'Shipment documentation was accurate, but you missed three morning shifts without notice, which left dispatch short during loading. Please inform me before 7 am if you cannot make it.'),
      r(-5, 3, 2, 3, 'Two more unplanned absences this month. When you are here, coordination with transporters is reasonable, but carriers have complained about late confirmations. Let us set up a weekly check-in to work through what is getting in the way.'),
      r(-4, 3, 4, 3, 'Clear improvement in attendance: only one planned leave, communicated well in advance. Thank you. Carrier confirmations are still occasionally late; try batching them at 10 am and 3 pm.'),
      r(-3, 4, 4, 4, 'Good month. The batching routine worked: carrier confirmations were on time almost every day and reefer-truck bookings for two key clients went smoothly. You also started helping Arjun with load planning.'),
      r(-2, 4, 5, 4, 'Full attendance and very reliable. You caught a temperature-log gap on an inbound vehicle before it was unloaded, which is exactly the vigilance we need. Next: take ownership of the weekly carrier scorecard.'),
      r(-1, 5, 5, 4, 'You took over the carrier scorecard and already used it to push one transporter to fix their late arrivals. Excellent quality of work. Keep sharing what you learn with the rest of the coordination desk.'),
    ],
  },
  {
    login: 'karan',
    name: 'Karan Malhotra',
    designation: 'Fleet Operations Executive',
    department: 'Fleet & Logistics',
    joinedOn: '2022-11-01',
    reviews: [
      r(-6, 4, 5, 4, 'Fleet utilisation reports were thorough and on time. You handled the breakdown on the Pune route calmly and had a replacement vehicle out within two hours.'),
      r(-5, 4, 4, 4, 'Solid month. Vehicle maintenance schedules are up to date. One late arrival this month; not a concern yet, just keep an eye on it.'),
      r(-4, 4, 3, 4, 'Output remains good, but you arrived late four times and left early twice without updating the shift log. Please keep the log current so the night team knows vehicle status.'),
      r(-3, 3, 3, 4, 'The GPS compliance check was skipped on two days and one reefer unit ran without a verified temperature reading. Attendance has not improved. Drivers trust you, which is valuable, but the basics need to be back on track.'),
      r(-2, 3, 2, 3, 'Attendance has become a real problem: six late starts and two unplanned absences. Utilisation reports were submitted late twice. I would like to understand if something is getting in the way, so let us talk this week.'),
      r(-1, 3, 2, 3, 'We agreed on the 8 am start, but that held only for the second half of the month. GPS checks are being done again, which is good. Drivers mentioned you were hard to reach during the night run.'),
      r(0, 2, 3, 3, 'Attendance improved slightly, but two fleet maintenance deadlines were missed, which put one reefer truck out of service for a day. Let us set clear weekly priorities together and review them every Monday.'),
    ],
  },
  {
    login: 'sneha',
    name: 'Sneha Reddy',
    designation: 'Quality Assurance Analyst',
    department: 'Quality & Compliance',
    joinedOn: '2024-02-12',
    reviews: [
      r(-6, 5, 4, 2, 'Your temperature-excursion investigations are the most thorough on the team. However, two colleagues said your audit findings were posted in the group chat before being discussed with them. Raise findings one-to-one first.'),
      r(-5, 5, 4, 3, 'Audit quality remains excellent, and this month you discussed findings privately first. That made a visible difference to how they were received.'),
      r(-4, 5, 5, 2, 'Exceptional catch on the mislabelled vaccine consignment. But you declined to help the warehouse team with their HACCP documentation when they asked, which slowed their certification prep. Expertise needs to be shared.'),
      r(-3, 4, 5, 3, 'Good work overall. You ran a short HACCP refresher for the warehouse team, which is a good start. A couple of reports had minor formatting errors; please double-check before sending.'),
      r(-2, 5, 5, 3, 'Strong month. Your root-cause analysis on the compressor failures is now the template for the team. Collaboration is improving, though you still tend to work alone on bigger investigations.'),
      r(-1, 5, 4, 4, 'You paired with Siddharth on the cold-chain validation and the result was better than either of you would have produced alone. Great to see. One late arrival was not logged in advance.'),
      r(0, 5, 5, 4, 'Thorough, accurate work as always, and the validation protocol you co-wrote is now approved. Keep pairing on large investigations; it is clearly working.'),
    ],
  },
  {
    login: 'vikram',
    name: 'Vikram Singh',
    designation: 'Warehouse Lead',
    department: 'Warehousing',
    joinedOn: '2021-06-07',
    reviews: [
      r(-6, 3, 4, 3, 'Daily operations ran smoothly. Inventory accuracy in your zone was 97%, slightly below the 98% target. Try spot-checking high-value SKUs mid-shift.'),
      r(-5, 3, 4, 4, 'Steady month. You coordinated well with Aarav on the chamber rebalancing. Accuracy is around target but not above it.'),
      r(-4, 3, 4, 3, 'Consistent and dependable, but the improvement we discussed (labelling the overflow zone) has not started yet. Pick one improvement and own it end to end next month.'),
      r(-3, 4, 4, 3, 'The overflow-zone labelling is done and pickers say it helps. Accuracy hit 98.5%. Team meetings could be more structured, so come with an agenda.'),
      r(-2, 3, 4, 3, 'Accuracy slipped back to 97% after two new joiners started; onboarding them with a checklist would help. Attendance excellent as always.'),
      r(-1, 3, 4, 3, 'Solid and reliable but similar to recent months. I would like to see more initiative, for example proposing how we handle peak-volume weeks rather than waiting for instructions.'),
    ],
  },
  {
    login: 'ishita',
    name: 'Ishita Banerjee',
    designation: 'Supply Chain Analyst',
    department: 'Planning & Analytics',
    joinedOn: '2024-09-02',
    reviews: [
      r(-4, 3, 4, 4, 'Your demand forecast for the dairy client was close, but the model missed the weekend spike. Spend some time with the warehouse leads to understand weekend patterns.'),
      r(-3, 4, 4, 4, 'Forecast accuracy improved after you added weekend seasonality. The weekly planning deck is clear and concise.'),
      r(-2, 4, 5, 4, 'Reliable month. You automated the stock-cover report, saving the planning team several hours a week.'),
      r(-1, 5, 5, 4, 'Outstanding analysis on cold-storage capacity for next quarter; leadership used it directly in the expansion discussion. Share your methods with Kavya so the team is not dependent on one person.'),
      r(0, 5, 5, 5, 'You ran two sessions with Kavya on the capacity model and documented it properly. Exceptional work across the board.'),
    ],
  },
  {
    login: 'rahul',
    name: 'Rahul Verma',
    designation: 'Refrigeration Technician',
    department: 'Maintenance',
    joinedOn: '2023-01-16',
    reviews: [
      r(-4, 4, 4, 4, 'Preventive maintenance on the blast freezers is fully on schedule. Good documentation of compressor readings.'),
      r(-3, 4, 4, 3, 'Technically strong month, but you changed the defrost schedule on chamber 2 without telling the warehouse team, which caused confusion during picking. Always communicate schedule changes.'),
      r(-2, 4, 3, 3, 'Repairs were completed quickly, though two call-outs were delayed because you were not reachable on the on-call phone. Keep it charged and with you during on-call weeks.'),
      r(-1, 4, 4, 3, 'On-call responsiveness is back to normal. Communication with the floor teams still needs work; a short note in the shift log after any maintenance change would solve most of this.'),
    ],
  },
  {
    login: 'neha',
    name: 'Neha Gupta',
    designation: 'Inventory Controller',
    department: 'Warehousing',
    joinedOn: '2022-03-21',
    reviews: [
      r(-4, 4, 5, 4, 'Monthly stock reconciliation closed on time with no unexplained variances. Thank you for covering Vikram\'s zone during his leave.'),
      r(-3, 4, 5, 4, 'Consistent, accurate work. Your expiry-date alerts prevented write-offs on two dairy batches.'),
      r(-2, 4, 5, 5, 'You organised the cross-team stock count and kept everyone aligned. Very good collaboration.'),
      r(-1, 4, 5, 4, 'Steady and dependable. To move from good to great, look at automating the variance report you currently build by hand; Ishita can help.'),
      r(0, 5, 5, 4, 'You automated the variance report with Ishita\'s help and it now runs daily. Great initiative.'),
    ],
  },
  {
    login: 'arjun',
    name: 'Arjun Pillai',
    designation: 'Dispatch Planner',
    department: 'Fleet & Logistics',
    joinedOn: '2024-05-06',
    reviews: [
      r(-4, 3, 3, 4, 'Route plans were workable but often finalised after 6 pm, leaving drivers little notice. Collaboration with Priya on load planning is good.'),
      r(-3, 3, 4, 4, 'Route plans are finalised earlier on most days. A few loads were under-utilised; check pallet counts against vehicle capacity before locking plans.'),
      r(-2, 4, 4, 4, 'Vehicle fill rate improved noticeably and route plans are ready by 4 pm on most days. Good, steady progress.'),
      r(-1, 4, 4, 5, 'You covered the dispatch desk alone for a week and kept every delivery on time while helping onboard Nikhil. Excellent teamwork.'),
    ],
  },
  {
    login: 'divya',
    name: 'Divya Menon',
    designation: 'Customer Success Executive',
    department: 'Client Services',
    joinedOn: '2023-07-03',
    reviews: [
      r(-4, 4, 4, 5, 'Client queries were resolved within SLA and two pharma clients praised your follow-ups. You also helped billing untangle a disputed invoice.'),
      r(-3, 4, 4, 4, 'Good month with response times within target. Include root causes, not just status, in your incident summaries to clients.'),
      r(-2, 4, 3, 4, 'Incident summaries now include root causes and clients noticed. Two late starts this month; please keep an eye on that.'),
      r(-1, 4, 4, 5, 'Strong month. You set up the monthly review call with our largest pharma client and coordinated QA and operations for it.'),
      r(0, 4, 4, 5, 'Consistently strong client handling. Next step: own the quarterly business review deck for two key accounts.'),
    ],
  },
  {
    login: 'siddharth',
    name: 'Siddharth Rao',
    designation: 'Temperature Compliance Officer',
    department: 'Quality & Compliance',
    joinedOn: '2022-09-12',
    reviews: [
      r(-4, 4, 5, 3, 'Compliance logs are complete and audit-ready. Respond faster when the warehouse team asks for help interpreting excursion data.'),
      r(-3, 4, 5, 4, 'Faster turnaround on excursion queries this month. Your reefer sensor audit found three faulty loggers before they caused problems.'),
      r(-2, 5, 5, 4, 'The cold-chain validation work with Sneha was excellent and the protocol is now under approval.'),
      r(-1, 4, 5, 4, 'Steady month. All data-logger calibration certificates were renewed before expiry.'),
    ],
  },
  {
    login: 'ananya',
    name: 'Ananya Joshi',
    designation: 'Procurement Executive',
    department: 'Procurement',
    joinedOn: '2025-03-10',
    reviews: [
      r(-4, 3, 4, 4, 'Purchase orders for packaging consumables were processed on time. Vendor comparison sheets need more detail on lead times.'),
      r(-3, 4, 4, 4, 'Vendor comparisons now include lead times and minimum order quantities, which makes them far more useful. You negotiated a better rate on insulated boxes.'),
      r(-2, 3, 4, 4, 'One urgent order for gel packs was raised late, causing a short stock-out. Set reorder alerts for critical consumables.'),
      r(-1, 3, 3, 4, 'Reorder alerts are in place. Two unplanned leave days this month. Collaboration with the warehouse on forecasting consumables is good.'),
    ],
  },
  {
    login: 'rohit',
    name: 'Rohit Das',
    designation: 'Maintenance Engineer',
    department: 'Maintenance',
    joinedOn: '2021-11-15',
    reviews: [
      r(-4, 4, 4, 4, 'Planned maintenance completion was 96% and generator load testing was done on schedule.'),
      r(-3, 4, 5, 4, 'Good month. You coordinated the dock-door seal replacement with minimal disruption to operations.'),
      r(-2, 4, 4, 3, 'Work quality is good, but the handover to Rahul on the compressor issue was incomplete and the same fault recurred. Use the handover template.'),
      r(-1, 4, 4, 4, 'Handovers now use the template. Energy-meter readings are being logged daily as agreed.'),
      r(0, 4, 5, 4, 'Planned maintenance completion reached 99% this month, your best yet. Thank you for the detailed handovers.'),
    ],
  },
  {
    login: 'kavya',
    name: 'Kavya Krishnan',
    designation: 'Data Analyst',
    department: 'Planning & Analytics',
    joinedOn: '2025-01-20',
    reviews: [
      r(-4, 3, 4, 3, 'Dashboards are accurate, but requests often wait several days without acknowledgement. Reply to each request with an estimated date.'),
      r(-3, 3, 4, 4, 'Requests are acknowledged promptly now. One dashboard used an outdated tariff table; add a data-freshness check before publishing.'),
      r(-2, 4, 4, 4, 'Data-freshness checks are in place and there were no errors this month. The client SLA dashboard is now used in weekly ops meetings.'),
      r(-1, 4, 5, 4, 'Good progress. You are picking up the capacity model from Ishita; keep documenting as you learn it.'),
    ],
  },
  {
    login: 'manish',
    name: 'Manish Yadav',
    designation: 'Route Planner',
    department: 'Fleet & Logistics',
    joinedOn: '2024-01-08',
    reviews: [
      r(-4, 2, 3, 3, 'Several routes exceeded the 6-hour limit for frozen goods without a planned reefer top-up stop. This is a compliance risk and must be checked on every plan.'),
      r(-3, 2, 3, 4, 'Two plans still missed the top-up stop. You worked well with drivers to collect feedback on road conditions, which is useful.'),
      r(-2, 3, 3, 3, 'No compliance misses this month after you started using the checklist. Plans are still conservative and fuel costs are above target.'),
      r(-1, 3, 4, 3, 'Steady improvement. Next, work with Arjun on combining low-volume routes to bring fuel costs down.'),
    ],
  },
  {
    login: 'pooja',
    name: 'Pooja Kulkarni',
    designation: 'Billing & Accounts Executive',
    department: 'Client Services',
    joinedOn: '2023-10-02',
    reviews: [
      r(-4, 4, 4, 4, 'Invoices were issued on time with no disputes. Good coordination with Divya on the pharma client\'s billing questions.'),
      r(-3, 4, 5, 4, 'Clean month. Month-end closing was ready a day early.'),
      r(-2, 4, 4, 4, 'Accurate and timely. Consider documenting the credit-note process; you are currently the only one who knows it.'),
      r(-1, 5, 4, 4, 'You documented the credit-note process and trained Divya as a backup. Billing accuracy has been 100% for three months.'),
      r(0, 4, 4, 4, 'Steady, accurate month. The backup arrangement with Divya worked well during your planned leave.'),
    ],
  },
  {
    login: 'aditya',
    name: 'Aditya Kumar',
    designation: 'Forklift Operations Lead',
    department: 'Warehousing',
    joinedOn: '2022-07-25',
    reviews: [
      r(-4, 3, 5, 4, 'Zero safety incidents on your shift. Loading throughput was slightly below target on two busy days.'),
      r(-3, 4, 5, 4, 'Throughput improved after you re-sequenced the loading bays. Good leadership of the forklift team.'),
      r(-2, 4, 5, 5, 'You ran the forklift safety refresher for all shifts and it was well received. Excellent teamwork.'),
      r(-1, 3, 5, 4, 'One minor racking collision on your shift with no injuries, but the incident report was filed late. Report incidents the same day.'),
    ],
  },
  {
    login: 'farhan',
    name: 'Farhan Qureshi',
    designation: 'Cold Chain Associate',
    department: 'Warehousing',
    joinedOn: { monthsAgo: 5, day: 6 },
    reviews: [
      r(-4, 3, 4, 3, 'Good first full month. You picked up the WMS scanning workflow quickly. Ask questions earlier rather than waiting until the end of the shift.'),
      r(-3, 3, 4, 4, 'More confident on the floor and asking for help at the right time. FEFO picking accuracy still needs attention.'),
      r(-2, 4, 4, 4, 'FEFO picking errors dropped to almost zero. Well done.'),
      r(-1, 4, 5, 4, 'Full attendance and dependable work. You are ready to start training on the blast-freezer area.'),
      r(0, 4, 5, 4, 'Training on the blast-freezer area went well and you are now signed off to work there independently.'),
    ],
  },
  {
    login: 'nikhil',
    name: 'Nikhil Bhat',
    designation: 'Junior Logistics Associate',
    department: 'Fleet & Logistics',
    joinedOn: { monthsAgo: 2, day: 5 },
    reviews: [
      r(-1, 3, 4, 4, 'Promising start. You learned the dispatch software quickly with Arjun\'s help. Double-check delivery addresses against the client master before printing manifests.'),
    ],
  },
  {
    login: 'riya',
    name: 'Riya Chatterjee',
    designation: 'Graduate Trainee',
    department: 'Planning & Analytics',
    joinedOn: { monthsAgo: 0, day: 1 },
    reviews: [],
  },
];
