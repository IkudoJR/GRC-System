/**
 * Demo data: my risk assessment of Avenloft Systems Group.
 *
 * Avenloft is a FICTIONAL company from the LabList training case GRC-RISK-001.
 * The people, systems and findings do not exist. The full case study is here:
 * https://github.com/IkudoJR/grc-case-studies
 */

const assets = {
  relay: ['Avenloft Relay (production)', 'Customer-facing SaaS platform for logistics and warehouse workflows, hosted in AWS. Used by 185 customers.', 'RESTRICTED'],
  portal: ['Partner Portal', 'Internet-facing portal used by partners.', 'CONFIDENTIAL'],
  github: ['GitHub Enterprise Cloud', 'Source code and software collaboration. Employee access is automated, contractor access is manual.', 'CONFIDENTIAL'],
  salesforce: ['Salesforce', 'CRM and enterprise customer records.', 'CONFIDENTIAL'],
  tickets: ['Customer support data', 'Support tickets, attachments and the exports that are shared with vendors.', 'RESTRICTED'],
  appliances: ['Legacy network appliances', 'Two appliances managed through a legacy gateway that does not support MFA or individual accounts.', 'INTERNAL'],
  endpoints: ['Corporate laptops', 'Employee laptops with full-disk encryption. EDR covers 98% of them.', 'INTERNAL'],
  okta: ['Okta', 'Workforce identity and single sign-on.', 'CONFIDENTIAL'],
  build: ['Linux build servers', '18 non-production servers that build software. They have no documented owner.', 'INTERNAL']
};

// key: [name, description, priority, status]
const controls = {
  backups: ['Daily backups with protected copies', 'Production databases are backed up every day and operations checks that the jobs finish.', 'HIGH', 'IMPLEMENTED'],
  restoreTest: ['Full restore test and updated runbook', 'Restore the application and database, measure the time, and correct the runbook, which still shows the old network layout.', 'HIGH', 'PLANNED'],
  waf: ['WAF rule on the Partner Portal', 'Temporary rule that blocks the known attack until the patch works. There is no evidence that it was tested.', 'HIGH', 'IMPLEMENTED'],
  scanning: ['Weekly vulnerability scanning', 'Internal and external scans every week. The scans find weaknesses, they do not stop attacks.', 'MEDIUM', 'IMPLEMENTED'],
  portalPatch: ['Partner Portal patch', 'Fix the partner session failures, then apply the vendor patch.', 'HIGH', 'PLANNED'],
  accessReview: ['Quarterly access review', 'System owners check who has access. The last review found three former contractors.', 'MEDIUM', 'IMPLEMENTED'],
  offboarding: ['Contractor offboarding tied to the contract end date', 'Remove access automatically when the contract ends, without waiting for a ticket.', 'HIGH', 'PLANNED'],
  gateway: ['VPN-only admin access with a vaulted password', 'Six administrators can reach the gateway through the VPN. Password check-outs are logged.', 'MEDIUM', 'IMPLEMENTED'],
  appliances: ['Replacement of the legacy appliances', 'New appliances would allow MFA and individual accounts. Proposed for the next fiscal year, not approved yet.', 'MEDIUM', 'NOT_IMPLEMENTED'],
  contract: ['Confidentiality clause in vendor contracts', 'Legal protection. It helps after a breach but does not prevent one.', 'LOW', 'IMPLEMENTED'],
  vendorReview: ['Vendor review based on data sensitivity', 'Make data sensitivity a required field, so inexpensive vendors that handle customer data are also reviewed.', 'HIGH', 'PLANNED'],
  edr: ['EDR and email filtering', 'Blocks malware and most phishing emails. EDR runs on 98% of laptops.', 'HIGH', 'IMPLEMENTED'],
  training: ['Annual training and phishing simulations', '91% of employees finished the training. The click rate is 6%, and 14% in Customer Success.', 'MEDIUM', 'IMPLEMENTED'],
  remedial: ['Extra training after repeated phishing failures', 'Mandatory for anyone who fails more than one simulation, starting with Customer Success.', 'MEDIUM', 'PLANNED'],
  logs: ['180-day log retention for Salesforce and GitHub', 'Detailed admin logs are kept for 30 days today. The company standard is 180 days.', 'MEDIUM', 'PLANNED'],
  encryption: ['Full-disk encryption on laptops', 'Protects the files on a laptop that is lost or stolen.', 'HIGH', 'IMPLEMENTED'],
  deletion: ['Proof of deletion when a support case closes', 'Support agents confirm that local copies of customer files are gone.', 'HIGH', 'PLANNED'],
  irPlan: ['Incident response plan', 'Reviewed six months ago, with current contacts and an escalation tree.', 'HIGH', 'IMPLEMENTED'],
  tabletop: ['Tabletop exercise: ransomware and loss of Okta', 'The last exercise was 22 months ago, before the AWS migration.', 'MEDIUM', 'PLANNED'],
  serverOwners: ['Owners and patch check for the build servers', 'Give each of the 18 servers an owner and check that they are patched.', 'MEDIUM', 'PLANNED'],
  aiRule: ['Rule against customer data in unapproved AI tools', 'Staff were told about the rule. There is no evidence that it is enforced.', 'MEDIUM', 'IMPLEMENTED'],
  aiIntake: ['AI inventory and approval process', 'List the AI tools in use and review each new request before it is approved.', 'HIGH', 'PLANNED']
};

const L = 'LOW', M = 'MODERATE', H = 'HIGH', VH = 'VERY_HIGH';

// priority: my order in the case study, with the reasons in the register.
// inherent and residual: [likelihood, impact].
// due: days after the date of the case (September 7, 2026). The seed counts them from
// today, so the demo looks the same whenever it is loaded.
const risks = [
  {
    ref: 'R-001', priority: 2, name: 'Extended Relay outage',
    description: 'If ransomware, data corruption or another major failure forces a full restore of Relay, then Avenloft may not recover within its 4-hour limit, because the full restore has not been tested in 14 months and the runbook still shows the old network layout. Customers would be offline for longer and could lose trust in Avenloft.',
    evidence: 'OBS-01', uncertainty: 'The real restore time. A successful test could lower this risk to Moderate.',
    inherent: [M, VH], residual: [M, VH],
    treatmentPlan: 'Update the runbook, then run a full restore test to check that Relay can be back within 4 hours.',
    owner: 'Priya Nair, VP Engineering', due: 115,
    assets: ['relay'], controls: ['backups', 'restoreTest']
  },
  {
    ref: 'R-002', priority: 1, name: 'Partner Portal data breach', status: 'IN_TREATMENT',
    description: 'If an attacker exploits the critical vulnerability on the Partner Portal and gets past the temporary WAF rule, then partner data may be exposed and the portal disrupted. The vulnerability has been open for 32 days and the exception has expired, which breaks the 30-day limit.',
    evidence: 'OBS-02', uncertainty: 'What data the portal holds, and whether the WAF rule works.',
    inherent: [H, H], residual: [H, H],
    treatmentPlan: 'Request a new written exception, reviewed by the CISO, and test the WAF rule. Fix the session failures and patch. If the patch fails again, restrict access to the portal.',
    owner: 'Priya Nair, VP Engineering', due: 54,
    assets: ['portal'], controls: ['waf', 'scanning', 'portalPatch']
  },
  {
    ref: 'R-003', priority: 8, name: 'Source code exposure by former contractors',
    description: 'If a former contractor, or an attacker using their credentials, still has GitHub access, then they could view or copy source code, because contractor offboarding depends on a ticket from the sponsor. This could hurt the competitive position of Avenloft and its chances with larger customers.',
    evidence: 'OBS-03, OBS-07', uncertainty: 'Logs were sampled and cover only 30 days, so earlier misuse cannot be ruled out.',
    inherent: [M, H], residual: [M, H],
    treatmentPlan: 'Check all contractor accounts first. Then tie offboarding to the contract end date, together with People Operations.',
    owner: 'Marcus Holloway, Director of IT', due: 84,
    assets: ['github'], controls: ['accessReview', 'offboarding']
  },
  {
    ref: 'R-004', priority: 11, name: 'Unauthorized or untraceable network changes',
    description: 'If an attacker gains VPN access and a gateway password, then they could change network appliances and disrupt the corporate network, because the gateway has no MFA. Staff and customer support could not work, and the shared account would make it hard to see who made the change.',
    evidence: 'OBS-04, OBS-10', uncertainty: 'Whether the VPN itself uses MFA. The replacement is proposed, not approved.',
    inherent: [M, H], residual: [L, H],
    treatmentPlan: 'Rated Low, but it breaks the tolerance for privileged access, so it should not just be accepted. Approve the replacement of the appliances. Until then, compare the vault check-outs with the appliance logs.',
    owner: 'Marcus Holloway, Director of IT', due: 54,
    assets: ['appliances'], controls: ['gateway', 'appliances']
  },
  {
    ref: 'R-005', priority: 3, name: 'Customer data exposure through unreviewed vendors',
    description: 'If an unreviewed vendor that holds customer ticket exports is breached or misuses the data, then customer data may be exposed, because security reviews depend mainly on spend and not on data sensitivity. This would damage customer trust and break contractual security commitments.',
    evidence: 'OBS-05, OBS-12', uncertainty: 'The security controls of the vendor. Weak controls could raise this risk to High.',
    inherent: [M, H], residual: [M, H],
    treatmentPlan: 'Pause or limit the ticket exports until the vendor is assessed. Make data sensitivity a required field in the workflow.',
    owner: 'Noah Grant, Director of Procurement', due: 115,
    assets: ['tickets'], controls: ['contract', 'vendorReview']
  },
  {
    ref: 'R-006', priority: 7, name: 'Business disruption from ransomware',
    description: 'If an employee clicks a phishing email and downloads ransomware, then connected corporate systems may be disrupted and staff and support could not work, because the click rate is 14% in Customer Success and repeated failures lead to no extra training.',
    evidence: 'OBS-06', uncertainty: 'Whether ransomware could reach Relay.',
    inherent: [VH, H], residual: [M, H],
    treatmentPlan: 'Make training mandatory after repeated phishing failures, starting with Customer Success. Bring the last 2% of laptops under EDR.',
    owner: 'Marcus Holloway, Director of IT', due: 84,
    assets: ['endpoints'], controls: ['edr', 'training', 'remedial']
  },
  {
    ref: 'R-007', priority: 9, name: 'Limited investigation of Salesforce and GitHub incidents',
    description: 'If an incident in Salesforce or GitHub is discovered more than 30 days after it happened, then Avenloft may not be able to find its full scope, because detailed admin logs are kept for only 30 days. This would slow the response and limit what Avenloft can tell customers.',
    evidence: 'OBS-07', uncertainty: 'Whether both services can keep 180 days of logs under the current plans.',
    inherent: [M, M], residual: [M, M],
    treatmentPlan: 'Extend the log retention of Salesforce and GitHub from 30 to 180 days.',
    owner: 'Maya Chen, CISO', due: 84,
    assets: ['salesforce', 'github'], controls: ['logs']
  },
  {
    ref: 'R-008', priority: 5, name: 'Customer data exposure from support laptops',
    description: 'If a support laptop with customer attachments is lost, stolen, infected or misused, then customer data may be exposed, because copies stay on the laptops after the case closes. About 18 such downloads happen each month, and there is no proof that copies are deleted.',
    evidence: 'OBS-08, OBS-06', uncertainty: 'How many files are already on laptops.',
    inherent: [H, H], residual: [M, H],
    treatmentPlan: 'Require proof of deletion when a case closes. Then look at DLP.',
    owner: 'Lena Ortiz, VP Customer Success', due: 115,
    assets: ['endpoints', 'tickets'], controls: ['encryption', 'edr', 'deletion']
  },
  {
    ref: 'R-009', priority: 4, name: 'Slow incident response',
    description: 'If a ransomware attack or an Okta outage occurs, then Avenloft may respond slowly and without clear coordination, because the last ransomware exercise was 22 months ago, came before the AWS migration and did not test the loss of Okta. This would prolong the disruption and damage customer trust.',
    evidence: 'OBS-09', uncertainty: 'How staff would work and respond without Okta.',
    inherent: [M, H], residual: [M, H],
    treatmentPlan: 'Run a tabletop exercise on ransomware and the loss of Okta, using the current AWS setup.',
    owner: 'Maya Chen, CISO', due: 84,
    assets: ['okta', 'endpoints'], controls: ['irPlan', 'tabletop']
  },
  {
    ref: 'R-010', priority: 10, name: 'Undetected compromise of build servers',
    description: 'If an attacker compromises one of the 18 Linux build servers, then it could go undetected, because the servers have no documented owner and the claim that they are patched has not been checked. This could disrupt software builds and delay product work.',
    evidence: 'OBS-11', uncertainty: 'The patching claim, and any link to production.',
    inherent: [M, M], residual: [M, M],
    treatmentPlan: 'Assign owners to the 18 servers and check the patching. Then close the rest of the inventory gap.',
    owner: 'Priya Nair, VP Engineering', due: 54,
    assets: ['build'], controls: ['serverOwners']
  },
  {
    ref: 'R-011', priority: 6, name: 'Customer data entering unapproved AI tools',
    description: 'If employees put customer or confidential data into an unapproved AI tool, then Avenloft may lose control of that data, because there is no AI inventory or approval process. This could break commitments made to customers.',
    evidence: 'OBS-12', uncertainty: 'Which AI tools are already in use.',
    inherent: [H, H], residual: [M, H],
    treatmentPlan: 'Create an AI inventory and approval process, then decide on the request from Customer Success.',
    owner: 'Maya Chen, CISO', due: 54,
    assets: ['tickets'], controls: ['aiRule', 'aiIntake', 'vendorReview']
  }
];

const frameworks = {
  iso: ['ISO/IEC 27001', '2022'],
  soc2: ['SOC 2', 'TSC 2017'],
  gdpr: ['GDPR', '2016/679'],
  pci: ['PCI DSS', '4.0.1']
};

// [framework, reference, title, what it asks for in my own words, status, controls, justification]
// The status of each requirement is my reading of the evidence in the case.
const requirements = [
  ['iso', 'A.5.9', 'Inventory of information and other associated assets', 'Keep a list of assets, and give each one an owner.', 'PARTIAL', ['serverOwners']],
  ['iso', 'A.5.10', 'Acceptable use of information and other associated assets', 'Set rules for how people may use information and systems.', 'PARTIAL', ['aiRule', 'aiIntake']],
  ['iso', 'A.5.18', 'Access rights', 'Give, review and remove access in a controlled way.', 'PARTIAL', ['accessReview', 'offboarding']],
  ['iso', 'A.5.19', 'Information security in supplier relationships', 'Manage the security risks that come from suppliers.', 'NON_COMPLIANT', ['vendorReview']],
  ['iso', 'A.5.20', 'Addressing information security within supplier agreements', 'Agree on security requirements with each supplier.', 'PARTIAL', ['contract', 'vendorReview']],
  ['iso', 'A.5.24', 'Information security incident management planning and preparation', 'Be ready for incidents, with clear roles and a plan.', 'PARTIAL', ['irPlan', 'tabletop']],
  ['iso', 'A.5.30', 'ICT readiness for business continuity', 'Plan and test that systems can be recovered in time.', 'NON_COMPLIANT', ['backups', 'restoreTest']],
  ['iso', 'A.6.3', 'Information security awareness, education and training', 'Train people and keep the training up to date.', 'PARTIAL', ['training', 'remedial']],
  ['iso', 'A.6.5', 'Responsibilities after termination or change of employment', 'Make clear what still applies when someone leaves, and act on it.', 'PARTIAL', ['offboarding']],
  ['iso', 'A.8.2', 'Privileged access rights', 'Limit and control administrator access.', 'PARTIAL', ['gateway', 'appliances']],
  ['iso', 'A.8.5', 'Secure authentication', 'Use authentication that fits the risk, such as MFA.', 'PARTIAL', ['appliances']],
  ['iso', 'A.8.7', 'Protection against malware', 'Protect systems against malware, supported by user awareness.', 'PARTIAL', ['edr', 'training']],
  ['iso', 'A.8.8', 'Management of technical vulnerabilities', 'Find vulnerabilities and fix them in time.', 'NON_COMPLIANT', ['scanning', 'waf', 'portalPatch']],
  ['iso', 'A.8.10', 'Information deletion', 'Delete information when it is no longer needed.', 'NON_COMPLIANT', ['deletion']],
  ['iso', 'A.8.13', 'Information backup', 'Keep backups and test them regularly.', 'PARTIAL', ['backups', 'restoreTest']],
  ['iso', 'A.8.15', 'Logging', 'Record events, and keep and review the logs.', 'PARTIAL', ['logs']],
  ['iso', 'A.8.24', 'Use of cryptography', 'Define and apply rules for encryption.', 'COMPLIANT', ['encryption']],
  ['soc2', 'CC6.1', 'Logical access security', 'Protect systems and data with access controls.', 'PARTIAL', ['gateway', 'appliances']],
  ['soc2', 'CC6.2', 'Registering users and removing access', 'Remove access when a person no longer needs it.', 'PARTIAL', ['accessReview', 'offboarding']],
  ['soc2', 'CC7.1', 'Detecting vulnerabilities', 'Monitor systems for new vulnerabilities.', 'COMPLIANT', ['scanning']],
  ['soc2', 'CC7.2', 'Monitoring for anomalies', 'Watch systems for signs of an attack or a failure.', 'PARTIAL', ['logs', 'edr']],
  ['soc2', 'CC7.4', 'Responding to security incidents', 'Follow a defined process when an incident happens.', 'PARTIAL', ['irPlan', 'tabletop']],
  ['soc2', 'CC9.2', 'Vendor and business partner risk', 'Assess and manage the risks from vendors.', 'NON_COMPLIANT', ['vendorReview']],
  ['soc2', 'A1.2', 'Backup and recovery infrastructure', 'Have backups and the infrastructure to recover.', 'COMPLIANT', ['backups']],
  ['soc2', 'A1.3', 'Testing the recovery plan', 'Test that recovery works.', 'NON_COMPLIANT', ['restoreTest']],
  ['gdpr', 'Art. 32', 'Security of processing', 'Protect personal data with measures that fit the risk.', 'NOT_ASSESSED', ['encryption', 'edr'], 'Check first whether Relay holds personal data of people in the EU.'],
  ['gdpr', 'Art. 33', 'Notifying the authority about a breach', 'Report a personal data breach within 72 hours.', 'NOT_ASSESSED', ['irPlan'], 'Check first whether Relay holds personal data of people in the EU.'],
  ['pci', 'Req. 3', 'Protect stored account data', 'Protect payment card data that is stored.', 'NOT_APPLICABLE', [], 'Relay does not process or store payment card data.'],
  ['pci', 'Req. 12.8', 'Risk from third-party service providers', 'Manage the providers that handle payment card data.', 'NOT_APPLICABLE', [], 'Relay does not process or store payment card data.']
];

module.exports = { assets, controls, risks, frameworks, requirements };
