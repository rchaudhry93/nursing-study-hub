/* N1 Diagnostic Assessment — Practice Item Bank & Target Catalog
 * Status: N1 study practice · Not faculty validated
 * Assessment ID: n1-diagnostic | Assessment Version: 1 | Bank Version: 1.2.0
 * Structured data for clinical review, offline execution, and Convika single-file inlining.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NSHDiagnosticBank = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  return {
  "assessmentId": "n1-diagnostic",
  "assessmentVersion": "1",
  "bankVersion": "1.2.0",
  "scoringVersion": "1",
  "statusLabel": "N1 study practice · Not faculty validated",
  "units": [
    {
      "id": "ron-bio",
      "label": "RON/BIO",
      "shortLabel": "RON/BIO",
      "localHref": "#ron-bio",
      "hostedHref": "#ron-bio",
      "arcadeUnitIndex": 0
    },
    {
      "id": "oxygen-circulation",
      "label": "Oxygenation & Circulation",
      "shortLabel": "Oxygen & Circ",
      "localHref": "#oxygen-circulation",
      "hostedHref": "#oxygen-circulation",
      "arcadeUnitIndex": 1
    },
    {
      "id": "neuromuscular-skeletal-sensory",
      "label": "Neuro, Mobility & Sensory",
      "shortLabel": "Neuro & Sensory",
      "localHref": "#neuromuscular-skeletal-sensory",
      "hostedHref": "#neuromuscular-skeletal-sensory",
      "arcadeUnitIndex": 2
    },
    {
      "id": "protection-and-regulation",
      "label": "Protection & Regulation",
      "shortLabel": "Protection & Reg",
      "localHref": "#protection-and-regulation",
      "hostedHref": "#protection-and-regulation",
      "arcadeUnitIndex": 3
    },
    {
      "id": "maternal-newborn-reproduction",
      "label": "Maternal, Newborn & Reproduction",
      "shortLabel": "Maternal & Newborn",
      "localHref": "#maternal-newborn-reproduction",
      "hostedHref": "#maternal-newborn-reproduction",
      "arcadeUnitIndex": 4
    },
    {
      "id": "ndee",
      "label": "NDEE",
      "shortLabel": "NDEE",
      "localHref": "#ndee",
      "hostedHref": "#ndee",
      "arcadeUnitIndex": 5
    }
  ],
  "skills": [
    {
      "id": "clinical-judgment",
      "label": "Clinical judgment and reassessment",
      "unitId": "ron-bio",
      "blueprintIndex": 0,
      "slotIds": [
        "clinical-judgment-01",
        "clinical-judgment-02"
      ]
    },
    {
      "id": "delegation-communication",
      "label": "Delegation and handoff",
      "unitId": "ron-bio",
      "blueprintIndex": 1,
      "slotIds": [
        "delegation-communication-01",
        "delegation-communication-02"
      ]
    },
    {
      "id": "medication-verification",
      "label": "Medication verification and allergy history",
      "unitId": "ron-bio",
      "blueprintIndex": 2,
      "slotIds": [
        "medication-verification-01",
        "medication-verification-02"
      ]
    },
    {
      "id": "oxygenation",
      "label": "Oxygenation and airway assessment",
      "unitId": "oxygen-circulation",
      "blueprintIndex": 3,
      "slotIds": [
        "oxygenation-01",
        "oxygenation-02"
      ]
    },
    {
      "id": "perfusion",
      "label": "Perfusion and congestion",
      "unitId": "oxygen-circulation",
      "blueprintIndex": 4,
      "slotIds": [
        "perfusion-01",
        "perfusion-02"
      ]
    },
    {
      "id": "sinus-rhythm",
      "label": "Sinus rhythms and conduction",
      "unitId": "oxygen-circulation",
      "blueprintIndex": 5,
      "slotIds": [
        "sinus-rhythm-01",
        "sinus-rhythm-02"
      ]
    },
    {
      "id": "sensory-changes",
      "label": "Sensory changes and urgent cues",
      "unitId": "neuromuscular-skeletal-sensory",
      "blueprintIndex": 6,
      "slotIds": [
        "sensory-changes-01",
        "sensory-changes-02"
      ]
    },
    {
      "id": "mobility-neurovascular",
      "label": "Mobility and neurovascular checks",
      "unitId": "neuromuscular-skeletal-sensory",
      "blueprintIndex": 7,
      "slotIds": [
        "mobility-neurovascular-01",
        "mobility-neurovascular-02"
      ]
    },
    {
      "id": "pressure-injury",
      "label": "Pressure injury risk and staging",
      "unitId": "neuromuscular-skeletal-sensory",
      "blueprintIndex": 8,
      "slotIds": [
        "pressure-injury-01",
        "pressure-injury-02"
      ]
    },
    {
      "id": "immune-mechanisms",
      "label": "Immune mechanisms and protection",
      "unitId": "protection-and-regulation",
      "blueprintIndex": 9,
      "slotIds": [
        "immune-mechanisms-01",
        "immune-mechanisms-02"
      ]
    },
    {
      "id": "infection-precautions",
      "label": "Infection precautions and deterioration",
      "unitId": "protection-and-regulation",
      "blueprintIndex": 10,
      "slotIds": [
        "infection-precautions-01",
        "infection-precautions-02"
      ]
    },
    {
      "id": "postoperative-care",
      "label": "Postoperative priorities",
      "unitId": "protection-and-regulation",
      "blueprintIndex": 11,
      "slotIds": [
        "postoperative-care-01",
        "postoperative-care-02"
      ]
    },
    {
      "id": "prenatal-monitoring",
      "label": "Prenatal screening and surveillance",
      "unitId": "maternal-newborn-reproduction",
      "blueprintIndex": 12,
      "slotIds": [
        "prenatal-monitoring-01",
        "prenatal-monitoring-02"
      ]
    },
    {
      "id": "pregnancy-warning-signs",
      "label": "Pregnancy warning signs",
      "unitId": "maternal-newborn-reproduction",
      "blueprintIndex": 13,
      "slotIds": [
        "pregnancy-warning-signs-01",
        "pregnancy-warning-signs-02"
      ]
    },
    {
      "id": "pregnancy-dating",
      "label": "Pregnancy dating and obstetric history",
      "unitId": "maternal-newborn-reproduction",
      "blueprintIndex": 14,
      "slotIds": [
        "pregnancy-dating-01",
        "pregnancy-dating-02"
      ]
    },
    {
      "id": "glucose-management",
      "label": "Glucose emergencies and diabetes medicines",
      "unitId": "ndee",
      "blueprintIndex": 15,
      "slotIds": [
        "glucose-management-01",
        "glucose-management-02"
      ]
    },
    {
      "id": "fluid-balance",
      "label": "Fluid balance and volume assessment",
      "unitId": "ndee",
      "blueprintIndex": 16,
      "slotIds": [
        "fluid-balance-01",
        "fluid-balance-02"
      ]
    },
    {
      "id": "electrolyte-patterns",
      "label": "Electrolyte patterns",
      "unitId": "ndee",
      "blueprintIndex": 17,
      "slotIds": [
        "electrolyte-patterns-01",
        "electrolyte-patterns-02"
      ]
    },
    {
      "id": "nutrition-feeding",
      "label": "Nutrition and feeding safety",
      "unitId": "ndee",
      "blueprintIndex": 18,
      "slotIds": [
        "nutrition-feeding-01",
        "nutrition-feeding-02"
      ]
    },
    {
      "id": "elimination",
      "label": "Urinary and bowel assessment",
      "unitId": "ndee",
      "blueprintIndex": 19,
      "slotIds": [
        "elimination-01",
        "elimination-02"
      ]
    }
  ],
  "items": [
    {
      "id": "clinical-judgment-01",
      "bankVersion": "1.2.0",
      "skillId": "clinical-judgment",
      "unitId": "ron-bio",
      "subskillLabel": "Recognizing acute changes warranting focused assessment",
      "objective": "Explain which acute change warrants a focused assessment.",
      "stem": "Four patients need attention during morning rounds. Which patient should you assess first?",
      "choices": [
        {
          "id": "clinical-judgment-01-a",
          "label": "A",
          "text": "A patient with chronic knee pain at the usual 6/10 who requests scheduled acetaminophen."
        },
        {
          "id": "clinical-judgment-01-b",
          "label": "B",
          "text": "A patient who now pauses for breath every few words while sitting upright."
        },
        {
          "id": "clinical-judgment-01-c",
          "label": "C",
          "text": "A postoperative patient who needs discharge teaching before the family arrives at noon."
        },
        {
          "id": "clinical-judgment-01-d",
          "label": "D",
          "text": "A patient due for a routine weight check before breakfast."
        }
      ],
      "correctChoiceId": "clinical-judgment-01-b",
      "safetyCriticalChoiceIds": [
        "clinical-judgment-01-a"
      ],
      "safetyRationale": "Deferring a new, rapidly worsening breathing change to address stable chronic pain risks acute airway or ventilatory deterioration.",
      "rationales": {
        "clinical-judgment-01-a": "Chronic baseline pain warrants timely comfort care, but prioritizing a routine pain request ahead of an acute change in breathing delays urgent ABC assessment.",
        "clinical-judgment-01-b": "A sudden inability to finish sentences represents an acute change in breathing status compared with baseline and requires immediate focused airway and respiratory assessment while arranging help for other patients.",
        "clinical-judgment-01-c": "Discharge teaching is important for a stable patient, but it does not outrank an acute physiologic threat to breathing.",
        "clinical-judgment-01-d": "A routine weight check can wait safely or be delegated once acute respiratory stability is addressed."
      },
      "sourceLessonPath": "N1 Learning Library/ron-bio/clinical-judgment.md",
      "sourceSectionHeading": "Notice the change before ranking the requests",
      "lessonId": "ron-bio/clinical-judgment",
      "roundKey": "priority-a-change-since-breakfast",
      "studyCuePrompt": "Compare a new pause for breath with pain at the patient’s usual level. What would make the pain report just as urgent?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Notice the change before ranking the requests"
    },
    {
      "id": "clinical-judgment-02",
      "bankVersion": "1.2.0",
      "skillId": "clinical-judgment",
      "unitId": "ron-bio",
      "subskillLabel": "Evaluating intervention response with follow-up cues",
      "objective": "Use the follow-up finding to judge whether an intervention helped.",
      "stem": "A patient with postoperative dizziness and a heart rate of 114 beats/min receives an ordered IV fluid bolus and is assisted to lie flat with legs supported. Which follow-up finding best indicates that the intervention is achieving the intended outcome?",
      "choices": [
        {
          "id": "clinical-judgment-02-a",
          "label": "A",
          "text": "The bed is low and the patient can reach the call light."
        },
        {
          "id": "clinical-judgment-02-b",
          "label": "B",
          "text": "The IV pump signals that the prescribed bolus finished on time."
        },
        {
          "id": "clinical-judgment-02-c",
          "label": "C",
          "text": "Dizziness resolves, pulse falls to 88/min, and urine output rises."
        },
        {
          "id": "clinical-judgment-02-d",
          "label": "D",
          "text": "The patient falls asleep and is difficult to awaken by voice."
        }
      ],
      "correctChoiceId": "clinical-judgment-02-c",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "clinical-judgment-02-b": "Completing the infusion confirms that an action was performed, not whether the patient's circulation or symptoms improved.",
        "clinical-judgment-02-c": "Evaluating outcomes requires rechecking the original cues—symptoms, heart rate, and perfusion indicators such as urine output—and comparing them with baseline.",
        "clinical-judgment-02-d": "New difficulty waking is a concerning decline in alertness rather than reassurance that perfusion improved, and requires immediate reassessment.",
        "clinical-judgment-02-a": "Bed safety measures are good practice, but they do not measure whether fluid therapy corrected dizziness and tachycardia."
      },
      "sourceLessonPath": "N1 Learning Library/ron-bio/head-to-toe.md",
      "sourceSectionHeading": "Close the loop",
      "lessonId": "ron-bio/head-to-toe",
      "roundKey": "sequence-apply-adpie",
      "studyCuePrompt": "Compare heart rate, blood pressure, mental status and urine output before and after the bolus. Identify what improved and what would prompt escalation.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Close the loop"
    },
    {
      "id": "delegation-communication-01",
      "bankVersion": "1.2.0",
      "skillId": "delegation-communication",
      "unitId": "ron-bio",
      "subskillLabel": "Safe delegation based on patient stability and scope",
      "objective": "Choose who should perform a task based on stability, assessment needs, and supervision.",
      "stem": "Earlier in the shift, an unlicensed assistive personnel (UAP) team member safely walked a stable patient down the hall with a walker. Before the afternoon walk, the patient reports new lightheadedness and mild chest tightness. What is the RN's appropriate decision?",
      "choices": [
        {
          "id": "delegation-communication-01-a",
          "label": "A",
          "text": "Stop the walk, assess the patient yourself, and escalate the symptoms."
        },
        {
          "id": "delegation-communication-01-b",
          "label": "B",
          "text": "Have the UAP compare heart and lung findings with this morning’s baseline."
        },
        {
          "id": "delegation-communication-01-c",
          "label": "C",
          "text": "Have the UAP shorten the walk and report any persistent symptoms."
        },
        {
          "id": "delegation-communication-01-d",
          "label": "D",
          "text": "Ask the UAP to check a standing blood pressure before you assess."
        }
      ],
      "correctChoiceId": "delegation-communication-01-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "delegation-communication-01-c": "Walking a patient with new dizziness and chest tightness violates the right circumstance because stability has changed and the patient could collapse or have an acute cardiac event.",
        "delegation-communication-01-d": "Having a dizzy patient stand for a blood pressure risks fainting and injury before the RN has assessed the new chest symptoms.",
        "delegation-communication-01-a": "A change in patient condition changes the circumstance. Nursing assessment, clinical judgment, and escalation remain RN responsibilities and cannot be delegated.",
        "delegation-communication-01-b": "Focused nursing assessment and clinical interpretation are outside UAP scope regardless of familiarity with the patient."
      },
      "sourceLessonPath": "N1 Learning Library/ron-bio/scope-ethics-delegation.md",
      "sourceSectionHeading": "The walker is the same. The patient’s condition changed.",
      "lessonId": "ron-bio/scope-ethics-delegation",
      "roundKey": "recall-which-responsibilities-stay-with-the-rn-when-a-routine-task-is-delegated",
      "studyCuePrompt": "Name the change that makes the walk unsafe. What can the assistant report, and what must the RN assess?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The walker is the same. The patient’s condition changed."
    },
    {
      "id": "delegation-communication-02",
      "bankVersion": "1.2.0",
      "skillId": "delegation-communication",
      "unitId": "ron-bio",
      "subskillLabel": "Structuring an urgent SBAR handoff and request",
      "objective": "Choose the relevant information and next request for an SBAR handoff.",
      "stem": "A postoperative patient becomes pale and dizzy with a blood pressure drop from 126/78 mm Hg to 88/54 mm Hg and a pulse of 116 beats/min. The rapid response team is on the way. Which statement best completes the Recommendation (R) portion of your SBAR call to the provider?",
      "choices": [
        {
          "id": "delegation-communication-02-a",
          "label": "A",
          "text": "“Let’s repeat the blood pressure in an hour and call again if it falls.”"
        },
        {
          "id": "delegation-communication-02-b",
          "label": "B",
          "text": "“The patient had abdominal surgery yesterday and started today at 126/78.”"
        },
        {
          "id": "delegation-communication-02-c",
          "label": "C",
          "text": "“I suspect internal bleeding because the patient appears pale and anxious.”"
        },
        {
          "id": "delegation-communication-02-d",
          "label": "D",
          "text": "“Please come to the bedside now. What orders should we start while you’re on the way?”"
        }
      ],
      "correctChoiceId": "delegation-communication-02-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "delegation-communication-02-b": "Surgical history and prior baseline blood pressure belong in the Background (B) section, not the Recommendation.",
        "delegation-communication-02-c": "Clinical interpretation belongs in Assessment (A), and labeling the patient 'anxious' omits objective cues and fails to state a clear request.",
        "delegation-communication-02-d": "The Recommendation states clearly what you need, how urgently you need it, what immediate response is underway, and clarifies next steps with closed-loop confirmation.",
        "delegation-communication-02-a": "Waiting an hour without requesting timely evaluation is passive communication that leaves an unstable patient's care plan unclear."
      },
      "sourceLessonPath": "N1 Learning Library/ron-bio/communication-and-documentation.md",
      "sourceSectionHeading": "Worked example — the discharge conversation becomes an urgent call",
      "lessonId": "ron-bio/communication-and-documentation",
      "roundKey": "sequence-build-an-sbar",
      "studyCuePrompt": "Give an SBAR report aloud. End with the action you need and when you need it.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — the discharge conversation becomes an urgent call"
    },
    {
      "id": "medication-verification-01",
      "bankVersion": "1.2.0",
      "skillId": "medication-verification",
      "unitId": "ron-bio",
      "subskillLabel": "Catching beta-lactam allergy conflicts before dosing",
      "objective": "Identify the allergy-history finding that requires clarification before administering the order.",
      "stem": "Before administering a scheduled dose of oral amoxicillin-clavulanate (Augmentin), you review the chart and speak with the patient. The barcode scans without error, and the patient mentions, “Last time I took amoxicillin, my lips swelled and I started wheezing.” What should you do first?",
      "choices": [
        {
          "id": "medication-verification-01-a",
          "label": "A",
          "text": "Give the dose as scanned because the order specifies the combination product."
        },
        {
          "id": "medication-verification-01-b",
          "label": "B",
          "text": "Pause the dose and clarify the reaction with the prescriber and pharmacist."
        },
        {
          "id": "medication-verification-01-c",
          "label": "C",
          "text": "Give half the dose and observe for wheezing before giving the remainder."
        },
        {
          "id": "medication-verification-01-d",
          "label": "D",
          "text": "Remove the allergy alert pending confirmation by formal allergy testing."
        }
      ],
      "correctChoiceId": "medication-verification-01-b",
      "safetyCriticalChoiceIds": [
        "medication-verification-01-a",
        "medication-verification-01-c"
      ],
      "safetyRationale": "Administering full or partial Augmentin exposes a patient with prior lip swelling and wheezing to amoxicillin, risking life-threatening anaphylaxis.",
      "rationales": {
        "medication-verification-01-a": "Augmentin contains amoxicillin plus clavulanate. Giving it despite prior lip swelling and wheezing risks severe anaphylaxis even when the barcode matches the order.",
        "medication-verification-01-b": "Lip swelling and wheezing indicate serious beta-lactam hypersensitivity. Pausing the dose and clarifying the ingredient conflict with prescriber and pharmacy prevents exposure.",
        "medication-verification-01-c": "A smaller dose can still trigger a life-threatening allergic reaction; nurses never 'test-dose' a suspected severe allergen.",
        "medication-verification-01-d": "Allergy entries should be clarified with specific reaction details, never silently deleted."
      },
      "sourceLessonPath": "N1 Learning Library/ron-bio/oral-medication-checks.md",
      "sourceSectionHeading": "The barcode matches. Then the patient describes throat swelling.",
      "lessonId": "ron-bio/oral-medication-checks",
      "roundKey": "cases-the-allergy-field",
      "studyCuePrompt": "Find the shared ingredient on both labels. Contrast a prior upset stomach with prior lip swelling and wheezing.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The barcode matches. Then the patient describes throat swelling."
    },
    {
      "id": "medication-verification-02",
      "bankVersion": "1.2.0",
      "skillId": "medication-verification",
      "unitId": "ron-bio",
      "subskillLabel": "Resolving oral product concentration and formulation mismatches",
      "objective": "Choose which discrepancy to resolve in an oral medication order or product check.",
      "stem": "A patient has an order for amoxicillin 250 mg by mouth. Yesterday the unit stocked 250 mg/5 mL suspension and you measured 5 mL. Today pharmacy supplies a bottle labeled 400 mg/5 mL. Allergy history is clear and swallowing is safe. What is the safest action?",
      "choices": [
        {
          "id": "medication-verification-02-a",
          "label": "A",
          "text": "Measure 3.125 mL of a combination product with the same amoxicillin concentration."
        },
        {
          "id": "medication-verification-02-b",
          "label": "B",
          "text": "Measure 5 mL of the new suspension to give the same prescribed dose."
        },
        {
          "id": "medication-verification-02-c",
          "label": "C",
          "text": "Measure about half a household teaspoon of the new suspension."
        },
        {
          "id": "medication-verification-02-d",
          "label": "D",
          "text": "Calculate 3.125 mL and check the rounding rule and oral syringe scale."
        }
      ],
      "correctChoiceId": "medication-verification-02-d",
      "safetyCriticalChoiceIds": [
        "medication-verification-02-b"
      ],
      "safetyRationale": "Giving the remembered 5 mL from a 400 mg/5 mL bottle delivers 400 mg instead of the ordered 250 mg, causing a medication dosing error.",
      "rationales": {
        "medication-verification-02-b": "Giving 5 mL of a 400 mg/5 mL bottle delivers 400 mg—an overdose compared with the ordered 250 mg.",
        "medication-verification-02-c": "Half a standard teaspoon would be 2.5 mL, or only 200 mg at this concentration. Household spoons also vary in size. Use a calibrated oral syringe.",
        "medication-verification-02-d": "The new bottle contains 400 ÷ 5 = 80 mg/mL. Divide 250 mg by 80 mg/mL to get 3.125 mL before rounding. Confirm the product, rounding rule and syringe markings before measuring.",
        "medication-verification-02-a": "A combination product adds a second active ingredient. Even a correct amoxicillin calculation cannot authorize a different product."
      },
      "sourceLessonPath": "N1 Learning Library/ron-bio/oral-medication-checks.md",
      "sourceSectionHeading": "Worked example — the dose stays the same and the bottle changes",
      "lessonId": "ron-bio/oral-medication-checks",
      "roundKey": "cases-the-allergy-field",
      "studyCuePrompt": "Calculate the volume from both concentrations. Use the oral medication lesson’s Dosage Math Studio setup link to practice matching the order in mg to the volume in mL.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — the dose stays the same and the bottle changes"
    },
    {
      "id": "oxygenation-01",
      "bankVersion": "1.2.0",
      "skillId": "oxygenation",
      "unitId": "oxygen-circulation",
      "subskillLabel": "Identifying impaired ventilation despite reassuring SpO2",
      "objective": "Connect a change in respirations or alertness to the impaired step in oxygen delivery.",
      "stem": "Forty minutes after receiving IV morphine, a postoperative patient on 2 L/min nasal cannula oxygen opens their eyes only briefly to voice and takes 8 very shallow breaths per minute. Pulse oximetry reads 96%. Which step in the oxygen pathway is most immediately impaired?",
      "choices": [
        {
          "id": "oxygenation-01-a",
          "label": "A",
          "text": "Ventilation, the movement of air into and out of the alveoli."
        },
        {
          "id": "oxygenation-01-b",
          "label": "B",
          "text": "Transport, the binding of oxygen to hemoglobin."
        },
        {
          "id": "oxygenation-01-c",
          "label": "C",
          "text": "Diffusion, the transfer of oxygen across the alveolar membrane."
        },
        {
          "id": "oxygenation-01-d",
          "label": "D",
          "text": "Perfusion, the delivery of oxygenated blood to peripheral tissues."
        }
      ],
      "correctChoiceId": "oxygenation-01-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "oxygenation-01-a": "Eight shallow breaths move too little air to clear CO₂. Oxygen may keep saturation high while ventilation fails. Call for emergency help, support breathing and follow the opioid reversal protocol.",
        "oxygenation-01-b": "Low hemoglobin reduces total oxygen transport, but the acute cues here are bradypnea, shallow breaths, and sedation after an opioid.",
        "oxygenation-01-c": "Diffusion refers to gas crossing the alveolar-capillary membrane; here the primary failure is inadequate air movement into and out of the lungs.",
        "oxygenation-01-d": "Perfusion is blood flow through tissues; the immediate post-opioid respiratory depression directly impairs ventilation."
      },
      "sourceLessonPath": "N1 Learning Library/oxygen-circulation/oxygen-pathway.md",
      "sourceSectionHeading": "Take one of those shallow breaths apart",
      "lessonId": "oxygen-circulation/oxygen-pathway",
      "roundKey": "match-what-part-of-oxygenation-changed",
      "studyCuePrompt": "Predict what happens to CO₂ when breaths become shallow. Explain why the oximeter can look reassuring on oxygen.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Take one of those shallow breaths apart"
    },
    {
      "id": "oxygenation-02",
      "bankVersion": "1.2.0",
      "skillId": "oxygenation",
      "unitId": "oxygen-circulation",
      "subskillLabel": "Responding to interrupted nonrebreather oxygen delivery",
      "objective": "Choose an appropriate response or reassessment when oxygen delivery is interrupted.",
      "stem": "A patient in acute respiratory distress is wearing a nonrebreather mask. You notice the reservoir bag completely flattens with every inspiration, and the patient looks more anxious and tachypneic. You stay with the patient, call for urgent help, and assess breathing. What should you do with the oxygen equipment?",
      "choices": [
        {
          "id": "oxygenation-02-a",
          "label": "A",
          "text": "Decrease the oxygen flow slightly and watch the bag between breaths."
        },
        {
          "id": "oxygenation-02-b",
          "label": "B",
          "text": "Continue the current flow and repeat the breathing assessment in 15 minutes."
        },
        {
          "id": "oxygenation-02-c",
          "label": "C",
          "text": "Check the oxygen supply, tubing, and flow immediately so the bag refills."
        },
        {
          "id": "oxygenation-02-d",
          "label": "D",
          "text": "Switch to a nasal cannula at 2 L/min and reassess the breathing pattern."
        }
      ],
      "correctChoiceId": "oxygenation-02-c",
      "safetyCriticalChoiceIds": [
        "oxygenation-02-a",
        "oxygenation-02-b"
      ],
      "safetyRationale": "Lowering oxygen flow or leaving a collapsing nonrebreather reservoir unaddressed deprives a distressed patient of oxygen reserve and risks rapid hypoxic deterioration.",
      "rationales": {
        "oxygenation-02-a": "Lowering flow worsens reservoir collapse; a nonrebreather requires high flow (commonly 10–15 L/min) so the reservoir stays inflated during inspiration.",
        "oxygenation-02-b": "A completely collapsing reservoir means inspiratory demand exceeds supply—leaving it unaddressed for 15 minutes places a distressed patient at immediate risk.",
        "oxygenation-02-c": "A flattening reservoir requires immediate assessment of the patient and the entire oxygen path (wall source, tubing, flowmeter) while summoning urgent help for worsening distress.",
        "oxygenation-02-d": "Dropping to a low-flow nasal cannula during acute distress drastically reduces delivered oxygen concentration."
      },
      "sourceLessonPath": "N1 Learning Library/oxygen-circulation/oxygen-devices.md",
      "sourceSectionHeading": "What if the patient needs much more gas with each breath?",
      "lessonId": "oxygen-circulation/oxygen-devices",
      "roundKey": "priority-reservoir-empties",
      "studyCuePrompt": "Trace oxygen from the wall to the reservoir. What should the bag do as the patient breathes in?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. What if the patient needs much more gas with each breath?"
    },
    {
      "id": "perfusion-01",
      "bankVersion": "1.2.0",
      "skillId": "perfusion",
      "unitId": "oxygen-circulation",
      "subskillLabel": "Recognizing poor tissue perfusion alongside blood pressure trends",
      "objective": "Use a blood pressure change alongside other cues to identify poor perfusion.",
      "stem": "After persistent vomiting, a patient's blood pressure has changed from 124/76 mm Hg to 106/78 mm Hg, while heart rate climbed from 74 to 116 beats/min. Skin is cool, the patient is newly restless, and urine output dropped to 15 mL over the past 2 hours. How should you interpret these findings?",
      "choices": [
        {
          "id": "perfusion-01-a",
          "label": "A",
          "text": "The faster pulse has restored cardiac output."
        },
        {
          "id": "perfusion-01-b",
          "label": "B",
          "text": "The change is inconclusive until another pressure reading is taken in an hour."
        },
        {
          "id": "perfusion-01-c",
          "label": "C",
          "text": "The systolic pressure above 100 suggests the kidneys still receive adequate flow."
        },
        {
          "id": "perfusion-01-d",
          "label": "D",
          "text": "Perfusion is falling despite the systolic pressure above 100 mm Hg."
        }
      ],
      "correctChoiceId": "perfusion-01-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "perfusion-01-c": "Vasoconstriction can temporarily support cuff blood pressure even while organs such as the brain and kidneys receive inadequate blood flow.",
        "perfusion-01-d": "Cool skin, restlessness, tachycardia, narrowing pulse pressure (from 48 to 28 mm Hg), and scant urine are classic bedside signs of falling stroke volume and compromised perfusion.",
        "perfusion-01-a": "A faster heart rate can only partly compensate for a sharp drop in stroke volume and leaves less filling time; clinical cues show perfusion is already impaired.",
        "perfusion-01-b": "Waiting an hour risks progression to overt hypotension and shock when multiple end-organ perfusion cues are already abnormal."
      },
      "sourceLessonPath": "N1 Learning Library/oxygen-circulation/pump-and-pressure.md",
      "sourceSectionHeading": "The pressure barely changed. The urine output did.",
      "lessonId": "oxygen-circulation/pump-and-pressure",
      "roundKey": "detective-check-tissue-perfusion",
      "studyCuePrompt": "Calculate both pulse pressures. Which skin, mental status and urine findings would concern you even with systolic pressure above 100?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The pressure barely changed. The urine output did."
    },
    {
      "id": "perfusion-02",
      "bankVersion": "1.2.0",
      "skillId": "perfusion",
      "unitId": "oxygen-circulation",
      "subskillLabel": "Connecting pulmonary congestion mechanisms to urgent reporting",
      "objective": "Relate congestion findings to their mechanism and choose which change to report.",
      "stem": "A patient with heart failure reports needing three pillows to breathe at night instead of one, and today you hear new bilateral lung crackles. After sitting upright, breathing feels slightly easier, but the patient is now newly confused with cool hands and scant urine output. What should you lead with when reporting to the provider?",
      "choices": [
        {
          "id": "perfusion-02-a",
          "label": "A",
          "text": "“Fluid retention is the main concern. Should we start compression stockings for leg swelling?”"
        },
        {
          "id": "perfusion-02-b",
          "label": "B",
          "text": "“The crackles persist and new confusion, cool hands, and low urine output suggest poor perfusion.”"
        },
        {
          "id": "perfusion-02-c",
          "label": "C",
          "text": "“Urine output is falling. Can we start a rapid saline bolus before reviewing the lung findings?”"
        },
        {
          "id": "perfusion-02-d",
          "label": "D",
          "text": "“Breathing improved when upright. Can we continue the current treatment and monitor symptoms?”"
        }
      ],
      "correctChoiceId": "perfusion-02-b",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "perfusion-02-d": "Easier breathing upright does not rule out poor forward flow; new confusion and scant urine signal acute organ hypoperfusion.",
        "perfusion-02-a": "Focusing only on peripheral edema misses both left-sided pulmonary congestion and acute low-output organ dysfunction.",
        "perfusion-02-b": "In heart failure, backward pressure causes lung congestion (orthopnea, crackles) while inadequate forward output causes shock cues (confusion, cool hands, low urine); both belong urgently in the report.",
        "perfusion-02-c": "Giving rapid IV fluids without reporting lung crackles can worsen pulmonary edema when low output stems from pump failure rather than fluid depletion."
      },
      "sourceLessonPath": "N1 Learning Library/oxygen-circulation/heart-failure-and-shock.md",
      "sourceSectionHeading": "Back to Leon — what goes first in the report?",
      "lessonId": "oxygen-circulation/heart-failure-and-shock",
      "roundKey": "cases-more-pillows-overnight",
      "studyCuePrompt": "Sort the findings into lung congestion and poor forward flow. Recheck both after sitting the patient up.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Back to Leon — what goes first in the report?"
    },
    {
      "id": "sinus-rhythm-01",
      "bankVersion": "1.2.0",
      "skillId": "sinus-rhythm",
      "unitId": "oxygen-circulation",
      "subskillLabel": "Evaluating sinus pattern, regularity, and rate on a strip",
      "objective": "Read rate, regularity, and the relationship between P waves and QRS complexes.",
      "stem": "On a standard 25 mm/s ECG strip, you count 5 narrow QRS complexes in a confirmed 6-second interval. Every QRS is preceded by a consistent upright P wave, the PR interval stays steady at 4 small boxes (0.16 s), and each R–R interval spans 6 large boxes. How do you classify this tracing while assessing the patient?",
      "choices": [
        {
          "id": "sinus-rhythm-01-a",
          "label": "A",
          "text": "Sinus bradycardia at about 50 beats/min."
        },
        {
          "id": "sinus-rhythm-01-b",
          "label": "B",
          "text": "Sinus tachycardia at about 120 beats/min."
        },
        {
          "id": "sinus-rhythm-01-c",
          "label": "C",
          "text": "First-degree AV block with a PR of 0.16 s."
        },
        {
          "id": "sinus-rhythm-01-d",
          "label": "D",
          "text": "Normal sinus rhythm at about 75 beats/min."
        }
      ],
      "correctChoiceId": "sinus-rhythm-01-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "sinus-rhythm-01-d": "Normal adult sinus rate is 60–100 beats/min (about 3–5 large boxes between R peaks), whereas 6 large boxes gives 300 ÷ 6 = 50 beats/min.",
        "sinus-rhythm-01-a": "The P waves and consistent PR support sinus rhythm. Five beats in six seconds gives 5 × 10 = 50/min. Six large boxes between beats gives 300 ÷ 6 = 50/min. Check pressure, alertness and symptoms to decide urgency.",
        "sinus-rhythm-01-b": "Sinus tachycardia requires a rate above 100 beats/min (fewer than 3 large boxes between R peaks).",
        "sinus-rhythm-01-c": "A PR interval of 0.16 seconds (4 small boxes) is within the normal adult range of 0.12–0.20 seconds, not prolonged (>0.20 s)."
      },
      "sourceLessonPath": "N1 Learning Library/oxygen-circulation/ecg-sinus-rhythms.md",
      "sourceSectionHeading": "Worked example — read the pattern, then calculate the rate",
      "lessonId": "oxygen-circulation/ecg-sinus-rhythms",
      "roundKey": "sequence-read-one-ecg-complex",
      "studyCuePrompt": "Check P waves and PR, then calculate the rate two ways. What symptoms would make this rhythm urgent?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — read the pattern, then calculate the rate"
    },
    {
      "id": "sinus-rhythm-02",
      "bankVersion": "1.2.0",
      "skillId": "sinus-rhythm",
      "unitId": "oxygen-circulation",
      "subskillLabel": "Recognizing symptomatic bradycardia and AV conduction delay",
      "objective": "Interpret symptomatic slowing when rate-control medicines and a changing PR interval are present.",
      "stem": "A patient scheduled for morning metoprolol received overnight IV diltiazem. Just before the morning dose, the patient feels faint, blood pressure is 84/48 mm Hg, pulse is 44 beats/min, and the PR interval has lengthened from 0.16 s yesterday to 0.24 s today (every P still followed by a QRS). What is the priority nursing action?",
      "choices": [
        {
          "id": "sinus-rhythm-02-a",
          "label": "A",
          "text": "Assist the patient to a chair to stimulate a faster pulse before reassessing."
        },
        {
          "id": "sinus-rhythm-02-b",
          "label": "B",
          "text": "Give metoprolol to maintain the usual schedule and repeat vitals in 30 minutes."
        },
        {
          "id": "sinus-rhythm-02-c",
          "label": "C",
          "text": "Defer metoprolol and summon urgent help for symptomatic bradycardia."
        },
        {
          "id": "sinus-rhythm-02-d",
          "label": "D",
          "text": "Request a change to future diltiazem doses and continue metoprolol as ordered."
        }
      ],
      "correctChoiceId": "sinus-rhythm-02-c",
      "safetyCriticalChoiceIds": [
        "sinus-rhythm-02-b"
      ],
      "safetyRationale": "Administering another AV-node-slowing beta blocker to a faint, hypotensive, severely bradycardic patient risks worsening heart block and cardiovascular collapse.",
      "rationales": {
        "sinus-rhythm-02-b": "Severe symptomatic bradycardia and hypotension require deferring further rate-slowing therapy and obtaining urgent clinical review; giving metoprolol now could worsen AV block and shock.",
        "sinus-rhythm-02-c": "Combining metoprolol and diltiazem compounds sinus and AV-node slowing (PR > 0.20 s). Immediate perfusion safety, urgent help, holding the dose pending review, and reporting both medication times and ECG changes are essential.",
        "sinus-rhythm-02-d": "Changing a future order leaves the immediate risk in place. Metoprolol now could further slow a rate of 44 while the patient is already hypotensive.",
        "sinus-rhythm-02-a": "Sitting a faint patient upright can further reduce blood flow to the brain. Protect against falls and summon help for the slow pulse and low pressure."
      },
      "sourceLessonPath": "N1 Learning Library/oxygen-circulation/rate-and-conduction.md",
      "sourceSectionHeading": "Worked example — what changed on the medication record?",
      "lessonId": "oxygen-circulation/rate-and-conduction",
      "roundKey": "cases-two-rate-control-orders",
      "studyCuePrompt": "Connect both medicines to the longer PR interval. Which pulse, pressure and symptom changes belong in the urgent call?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — what changed on the medication record?"
    },
    {
      "id": "sensory-changes-01",
      "bankVersion": "1.2.0",
      "skillId": "sensory-changes",
      "unitId": "neuromuscular-skeletal-sensory",
      "subskillLabel": "Triaging acute vision-threatening symptom patterns",
      "objective": "Use a pattern of acute visual symptoms to distinguish urgent conditions.",
      "stem": "Two clinic callers describe eye changes. Caller 1 reports sudden severe unilateral eye pain, rainbow halos around lights, blurred vision, and nausea. Caller 2 reports painless flashes of light followed by a dark curtain across one eye's visual field. Which triage interpretation is accurate?",
      "choices": [
        {
          "id": "sensory-changes-01-a",
          "label": "A",
          "text": "Refer Caller 1 urgently and arrange routine follow-up for Caller 2 because the eye is painless."
        },
        {
          "id": "sensory-changes-01-b",
          "label": "B",
          "text": "Refer both urgently for possible angle closure in Caller 1 and retinal detachment in Caller 2."
        },
        {
          "id": "sensory-changes-01-c",
          "label": "C",
          "text": "Arrange outpatient visits for possible cataract in Caller 1 and macular degeneration in Caller 2."
        },
        {
          "id": "sensory-changes-01-d",
          "label": "D",
          "text": "Suggest lubricating drops for both callers and arrange review tomorrow if symptoms persist."
        }
      ],
      "correctChoiceId": "sensory-changes-01-b",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "sensory-changes-01-a": "Retinal detachment is typically painless yet threatens permanent vision loss if emergency evaluation is delayed.",
        "sensory-changes-01-b": "Sudden severe eye pain with halos and nausea suggests acute angle-closure glaucoma (rapid pressure rise), while painless flashes with a dark curtain suggest retinal detachment; both are vision emergencies.",
        "sensory-changes-01-c": "Cataracts cause gradual painless clouding and glare over time, and macular degeneration causes central visual distortion rather than an acute spreading curtain.",
        "sensory-changes-01-d": "Delaying emergency care overnight for either acute angle closure or retinal detachment risks irreversible vision loss."
      },
      "sourceLessonPath": "N1 Learning Library/neuromuscular-skeletal-sensory/vision-change-triage.md",
      "sourceSectionHeading": "When pain changes the assessment",
      "lessonId": "neuromuscular-skeletal-sensory/vision-change-triage",
      "roundKey": "symptoms-glaucoma-and-retinal-detachment",
      "studyCuePrompt": "Contrast sudden halos and pain with a painless curtain. Explain why both patients need emergency eye care.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. When pain changes the assessment"
    },
    {
      "id": "sensory-changes-02",
      "bankVersion": "1.2.0",
      "skillId": "sensory-changes",
      "unitId": "neuromuscular-skeletal-sensory",
      "subskillLabel": "Distinguishing familiar inner-ear vertigo from acute neurologic red flags",
      "objective": "Use associated findings and onset to distinguish a familiar vertigo episode from an acute change.",
      "stem": "A patient with a history of Ménière disease usually experiences spinning episodes with left ear fullness and ringing. Today the patient suddenly develops spinning along with new double vision, slurred speech, and inability to stand upright. You protect the patient from falling. What should you do next?",
      "choices": [
        {
          "id": "sensory-changes-02-a",
          "label": "A",
          "text": "Irrigate the ear with warm water to relieve fullness."
        },
        {
          "id": "sensory-changes-02-b",
          "label": "B",
          "text": "Assess gait with one assistant to see whether movement improves balance."
        },
        {
          "id": "sensory-changes-02-c",
          "label": "C",
          "text": "Give the usual prescribed meclizine and reassess in a darkened room."
        },
        {
          "id": "sensory-changes-02-d",
          "label": "D",
          "text": "Activate the stroke response and establish the last-known-well time."
        }
      ],
      "correctChoiceId": "sensory-changes-02-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "sensory-changes-02-c": "Treating new double vision, slurred speech, and sudden inability to walk as a routine Ménière episode delays time-critical stroke evaluation.",
        "sensory-changes-02-d": "Vertigo accompanied by focal neurologic deficits (diplopia, dysarthria, sudden inability to walk) signals a possible posterior circulation stroke and requires immediate fall protection and emergency stroke activation.",
        "sensory-changes-02-a": "Ear canal irrigation does not treat inner-ear vertigo or stroke and risks harm if eardrum status is unknown.",
        "sensory-changes-02-b": "Attempting to ambulate a patient with sudden severe gait instability and neurologic deficits creates high fall and injury risk."
      },
      "sourceLessonPath": "N1 Learning Library/neuromuscular-skeletal-sensory/ear-infection-and-vertigo.md",
      "sourceSectionHeading": "The room spins, then the left ear feels blocked",
      "lessonId": "neuromuscular-skeletal-sensory/ear-infection-and-vertigo",
      "roundKey": "cases-vertigo-feels-different",
      "studyCuePrompt": "Identify what is new compared with the usual vertigo episode. What time should you establish and report?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The room spins, then the left ear feels blocked"
    },
    {
      "id": "mobility-neurovascular-01",
      "bankVersion": "1.2.0",
      "skillId": "mobility-neurovascular",
      "unitId": "neuromuscular-skeletal-sensory",
      "subskillLabel": "Matching transfer assistance to current mobility and fall cues",
      "objective": "Choose safe assistance for a transfer using mobility and fall-risk findings.",
      "stem": "A patient walked independently with a walker during morning therapy. After lunch, the patient received an oral opioid and IV furosemide, now asks urgently to use the bathroom, and sways slightly while feeling lightheaded at the edge of the bed. What should you do next?",
      "choices": [
        {
          "id": "mobility-neurovascular-01-a",
          "label": "A",
          "text": "Place the walker within reach and ask the patient to call if symptoms worsen on standing."
        },
        {
          "id": "mobility-neurovascular-01-b",
          "label": "B",
          "text": "Walk alongside the patient to the bathroom using the walker that worked this morning."
        },
        {
          "id": "mobility-neurovascular-01-c",
          "label": "C",
          "text": "Support the patient, reassess alertness and BP, and plan assisted toileting."
        },
        {
          "id": "mobility-neurovascular-01-d",
          "label": "D",
          "text": "Request a catheter to reduce urgent trips to the bathroom."
        }
      ],
      "correctChoiceId": "mobility-neurovascular-01-c",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "mobility-neurovascular-01-b": "Morning mobility no longer reflects current risk after an opioid and diuretic; transferring a swaying, lightheaded patient invites a fall.",
        "mobility-neurovascular-01-c": "Current sitting balance, dizziness, and medication effects govern transfer safety. Supporting the patient back to safety, reassessing, and adapting the toileting plan prevents injury.",
        "mobility-neurovascular-01-d": "Urinary catheters carry infection and trauma risks and are not an appropriate solution for bathroom urgency.",
        "mobility-neurovascular-01-a": "Leaving a lightheaded patient to stand alone creates an immediate fall hazard."
      },
      "sourceLessonPath": "N1 Learning Library/neuromuscular-skeletal-sensory/mobility-neuro-and-falls.md",
      "sourceSectionHeading": "What changed between the morning assessment and the fall?",
      "lessonId": "neuromuscular-skeletal-sensory/mobility-neuro-and-falls",
      "roundKey": "priority-during-a-transfer",
      "studyCuePrompt": "Reassess this transfer after the opioid and diuretic. How would you meet the toileting need safely now?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. What changed between the morning assessment and the fall?"
    },
    {
      "id": "mobility-neurovascular-02",
      "bankVersion": "1.2.0",
      "skillId": "mobility-neurovascular",
      "unitId": "neuromuscular-skeletal-sensory",
      "subskillLabel": "Recognizing early compartment syndrome under a cast",
      "objective": "Spot a worsening neurovascular change after immobilization.",
      "stem": "Six hours after receiving a lower-leg cast, a patient reports steadily worsening pain unrelieved by ordered analgesia and tingling in the toes. Gently extending the patient's toes passively triggers sharp, severe pain, though a pedal pulse is still palpable. What is your priority action?",
      "choices": [
        {
          "id": "mobility-neurovascular-02-a",
          "label": "A",
          "text": "Compare both limbs promptly and escalate suspected compartment syndrome now."
        },
        {
          "id": "mobility-neurovascular-02-b",
          "label": "B",
          "text": "Give the next oral analgesic and ask the patient to move their toes hourly."
        },
        {
          "id": "mobility-neurovascular-02-c",
          "label": "C",
          "text": "Use the palpable pedal pulse as reassurance and repeat the assessment in two hours."
        },
        {
          "id": "mobility-neurovascular-02-d",
          "label": "D",
          "text": "Apply a snug ice pack and elevate the leg above heart level until morning rounds."
        }
      ],
      "correctChoiceId": "mobility-neurovascular-02-a",
      "safetyCriticalChoiceIds": [
        "mobility-neurovascular-02-c"
      ],
      "safetyRationale": "Delaying escalation because a pulse is still present misses early compartment syndrome, risking permanent nerve and muscle necrosis.",
      "rationales": {
        "mobility-neurovascular-02-c": "Pulselessness is a late finding; high compartment pressure can injure microcirculation and nerves while large arterial pulses remain palpable.",
        "mobility-neurovascular-02-d": "Waiting for morning rounds delays limb-saving surgical or cast-release evaluation when acute compartment syndrome is suspected.",
        "mobility-neurovascular-02-a": "Escalating pain unrelieved by medication, pain with passive stretch, and paresthesia are hallmark early warnings of compartment syndrome requiring immediate emergency escalation.",
        "mobility-neurovascular-02-b": "Masking or deferring evaluation of progressive ischemic pain with another analgesic delays urgent decompression."
      },
      "sourceLessonPath": "N1 Learning Library/neuromuscular-skeletal-sensory/mobility-neuro-and-falls.md",
      "sourceSectionHeading": "Worked example — the cast feels tighter",
      "lessonId": "neuromuscular-skeletal-sensory/mobility-neuro-and-falls",
      "roundKey": "cases-pain-beneath-a-cast",
      "studyCuePrompt": "Explain why pain with passive stretch and tingling matter even with a pulse. Which changes need immediate escalation?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — the cast feels tighter"
    },
    {
      "id": "pressure-injury-01",
      "bankVersion": "1.2.0",
      "skillId": "pressure-injury",
      "unitId": "neuromuscular-skeletal-sensory",
      "subskillLabel": "Identifying deep tissue vulnerability on an intact heel",
      "objective": "Recognize the bedside cues that make an intact heel vulnerable.",
      "stem": "An immobilized patient has been unable to turn independently overnight. This morning the right heel skin is completely intact, yet it shows a persistent deep maroon area that feels firmer and more tender than the left heel even after lifting it off the mattress. Which action is most appropriate?",
      "choices": [
        {
          "id": "pressure-injury-01-a",
          "label": "A",
          "text": "Treat the discoloration as moisture damage and apply a skin barrier."
        },
        {
          "id": "pressure-injury-01-b",
          "label": "B",
          "text": "Massage the discolored area with lotion and reassess it tomorrow."
        },
        {
          "id": "pressure-injury-01-c",
          "label": "C",
          "text": "Document intact skin and continue the existing prevention schedule."
        },
        {
          "id": "pressure-injury-01-d",
          "label": "D",
          "text": "Offload the heel completely and report possible deep tissue pressure injury."
        }
      ],
      "correctChoiceId": "pressure-injury-01-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "pressure-injury-01-b": "Massaging discolored tissue over a bony prominence can worsen shear and deeper capillary damage.",
        "pressure-injury-01-c": "Intact surface skin can conceal severe underlying soft-tissue compression between bone and mattress.",
        "pressure-injury-01-d": "Persistent deep maroon/purple discoloration with firmness and tenderness over a bony prominence signals possible deep tissue pressure injury (DTPI); immediate offloading and escalation are required.",
        "pressure-injury-01-a": "Moisture-associated skin damage typically presents as diffuse shallow irritation where moisture contacts skin, not localized firm maroon discoloration on a pressure-bearing heel."
      },
      "sourceLessonPath": "N1 Learning Library/neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing.md",
      "sourceSectionHeading": "The heel is purple. The skin is still closed.",
      "lessonId": "neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing",
      "roundKey": "detective-find-pressure-injury-risk",
      "studyCuePrompt": "Compare a maroon, boggy heel with intact nonblanchable redness. What action do both findings require?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The heel is purple. The skin is still closed."
    },
    {
      "id": "pressure-injury-02",
      "bankVersion": "1.2.0",
      "skillId": "pressure-injury",
      "unitId": "neuromuscular-skeletal-sensory",
      "subskillLabel": "Distinguishing pressure injury staging categories by visible tissue",
      "objective": "Use tissue and color cues to distinguish pressure injury categories.",
      "stem": "During a sacral wound assessment, you observe full-thickness skin loss whose wound bed is completely covered with thick yellow slough and dark adherent eschar, so you cannot see the wound base. How should you categorize this pressure injury?",
      "choices": [
        {
          "id": "pressure-injury-02-a",
          "label": "A",
          "text": "Stage 3, because bone and tendon are not visible."
        },
        {
          "id": "pressure-injury-02-b",
          "label": "B",
          "text": "Unstageable, because the wound base is hidden from view."
        },
        {
          "id": "pressure-injury-02-c",
          "label": "C",
          "text": "Stage 4, because the dark tissue suggests bone involvement."
        },
        {
          "id": "pressure-injury-02-d",
          "label": "D",
          "text": "Stage 2, because the skin surface is broken."
        }
      ],
      "correctChoiceId": "pressure-injury-02-b",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "pressure-injury-02-d": "Stage 2 involves partial-thickness loss with viable exposed dermis or a serum-filled blister, without slough or eschar.",
        "pressure-injury-02-a": "You cannot assume Stage 3 when slough or eschar hides whether fascia, muscle, tendon, or bone is involved underneath.",
        "pressure-injury-02-b": "When slough or eschar obscures the base of a full-thickness injury so depth cannot be confirmed, the injury is classified as Unstageable.",
        "pressure-injury-02-c": "Stage 4 requires directly visible or palpable deep structures (fascia, muscle, tendon, ligament, cartilage, or bone), which cannot be confirmed beneath obscuring eschar."
      },
      "sourceLessonPath": "N1 Learning Library/neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing.md",
      "sourceSectionHeading": "Once pressure is established, what can you actually see?",
      "lessonId": "neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing",
      "roundKey": "symptoms-pressure-injury-staging",
      "studyCuePrompt": "Explain what you can document when slough hides the base. What visible or palpable structure would support stage 4?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Once pressure is established, what can you actually see?"
    },
    {
      "id": "immune-mechanisms-01",
      "bankVersion": "1.2.0",
      "skillId": "immune-mechanisms",
      "unitId": "protection-and-regulation",
      "subskillLabel": "Comparing active vaccine memory with passive antibody protection",
      "objective": "Predict a timing or memory difference between vaccine-induced and passive protection.",
      "stem": "After a potential hepatitis B exposure, a newborn receives both hepatitis B immune globulin (HBIG) and the first dose of the hepatitis B vaccine. Which explanation accurately compares what each injection provides?",
      "choices": [
        {
          "id": "immune-mechanisms-01-a",
          "label": "A",
          "text": "Both injections supply ready-made antibodies, completing protection at birth."
        },
        {
          "id": "immune-mechanisms-01-b",
          "label": "B",
          "text": "Both injections strengthen innate defenses without involving antibodies."
        },
        {
          "id": "immune-mechanisms-01-c",
          "label": "C",
          "text": "HBIG supplies temporary antibodies and the vaccine builds immune memory."
        },
        {
          "id": "immune-mechanisms-01-d",
          "label": "D",
          "text": "HBIG builds lasting immune memory and the vaccine supplies temporary antibodies."
        }
      ],
      "correctChoiceId": "immune-mechanisms-01-c",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "immune-mechanisms-01-c": "Donor antibodies in immune globulin protect immediately but break down without creating memory; the vaccine trains the recipient's own adaptive cells so memory cells can respond faster later.",
        "immune-mechanisms-01-d": "This reverses the two mechanisms: immune globulin supplies borrowed antibodies (temporary, no memory), while vaccination induces active learning and memory.",
        "immune-mechanisms-01-a": "Passive antibodies fade over time, and completing the vaccine series is needed to establish lasting active protection.",
        "immune-mechanisms-01-b": "Both involve adaptive humoral immunity (antibodies), differing in whether the recipient's immune system made them or received them ready-made."
      },
      "sourceLessonPath": "N1 Learning Library/protection-and-regulation/immune-defenses.md",
      "sourceSectionHeading": "Active and passive immunity",
      "lessonId": "protection-and-regulation/immune-defenses",
      "roundKey": "match-find-the-immune-mechanism",
      "studyCuePrompt": "For each injection, name who made the antibodies and whether the newborn develops immune memory.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Active and passive immunity"
    },
    {
      "id": "immune-mechanisms-02",
      "bankVersion": "1.2.0",
      "skillId": "immune-mechanisms",
      "unitId": "protection-and-regulation",
      "subskillLabel": "Distinguishing rapid innate barriers/cells from specific adaptive responses",
      "objective": "Distinguish an innate response from a specific adaptive response in a new scenario.",
      "stem": "Soon after a gardener scrapes a forearm on a thorn, local blood vessels dilate and neutrophils begin moving toward bacteria at the wound site. Days later, lymphocytes in a nearby lymph node expand specifically against one bacterial surface antigen and generate memory cells. Which statement accurately classifies these two responses?",
      "choices": [
        {
          "id": "immune-mechanisms-02-a",
          "label": "A",
          "text": "Neutrophil recruitment is innate and antigen-specific memory is adaptive."
        },
        {
          "id": "immune-mechanisms-02-b",
          "label": "B",
          "text": "The early response is humoral and the later lymph-node response is innate."
        },
        {
          "id": "immune-mechanisms-02-c",
          "label": "C",
          "text": "The enlarged node reflects a shift in blood cell production from the marrow."
        },
        {
          "id": "immune-mechanisms-02-d",
          "label": "D",
          "text": "Both phases are adaptive because both involve recruitment of white blood cells."
        }
      ],
      "correctChoiceId": "immune-mechanisms-02-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "immune-mechanisms-02-d": "Not all white blood cells are adaptive; neutrophils and natural killer cells act rapidly against broad patterns as part of innate immunity.",
        "immune-mechanisms-02-a": "Innate defenses (skin barrier, neutrophils, macrophages, NK cells) act rapidly and broadly, whereas adaptive B and T lymphocytes require time to activate against a specific antigen and form memory.",
        "immune-mechanisms-02-b": "Humoral immunity is antibody-mediated adaptive immunity from B-cell-derived plasma cells, not immediate neutrophil phagocytosis.",
        "immune-mechanisms-02-c": "Blood cell precursors develop in active red bone marrow; lymph nodes enlarge because lymphocytes encounter antigens, activate, and multiply there."
      },
      "sourceLessonPath": "N1 Learning Library/protection-and-regulation/immune-defenses.md",
      "sourceSectionHeading": "Why adaptive immunity takes time",
      "lessonId": "protection-and-regulation/immune-defenses",
      "roundKey": "clusters-how-the-body-defends-itself",
      "studyCuePrompt": "Trace the response from the scrape to the lymph node. What changes when the same antigen appears again?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Why adaptive immunity takes time"
    },
    {
      "id": "infection-precautions-01",
      "bankVersion": "1.2.0",
      "skillId": "infection-precautions",
      "unitId": "protection-and-regulation",
      "subskillLabel": "Matching transmission route to isolation precautions and hand hygiene",
      "objective": "Match a transmission risk to the corresponding isolation decision.",
      "stem": "A hospitalized patient develops frequent watery diarrhea, and testing is pending for Clostridioides difficile (C. difficile). Which infection-prevention combination best matches this transmission risk?",
      "choices": [
        {
          "id": "infection-precautions-01-a",
          "label": "A",
          "text": "Use droplet precautions and a surgical mask for close bedside care."
        },
        {
          "id": "infection-precautions-01-b",
          "label": "B",
          "text": "Use contact precautions with dedicated equipment, gloves, and a gown."
        },
        {
          "id": "infection-precautions-01-c",
          "label": "C",
          "text": "Use airborne precautions with a fitted N95 and a negative-pressure room."
        },
        {
          "id": "infection-precautions-01-d",
          "label": "D",
          "text": "Use standard precautions and alcohol hand rub when leaving the room."
        }
      ],
      "correctChoiceId": "infection-precautions-01-b",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "infection-precautions-01-d": "Standard precautions continue, but suspected C. difficile also requires contact precautions. Alcohol hand rub alone does not reliably remove spores. Follow the course and facility handwashing guidance.",
        "infection-precautions-01-a": "Droplet precautions target respiratory secretions (such as influenza or pertussis), not enteric spore transmission.",
        "infection-precautions-01-b": "Suspected or confirmed C. difficile calls for contact precautions (gown and gloves), dedicated equipment, sporicidal disinfection, and soap-and-water washing per policy because alcohol rub does not reliably eliminate spores.",
        "infection-precautions-01-c": "Airborne isolation with an N95 respirator is used for organisms such as pulmonary tuberculosis or measles, not C. difficile."
      },
      "sourceLessonPath": "N1 Learning Library/protection-and-regulation/asepsis-isolation-and-ppe.md",
      "sourceSectionHeading": "What changes when the door sign names a route?",
      "lessonId": "protection-and-regulation/asepsis-isolation-and-ppe",
      "roundKey": "sort-select-the-isolation-category",
      "studyCuePrompt": "Follow contamination from a patient’s hand to a shared cuff. Which precautions interrupt that route?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. What changes when the door sign names a route?"
    },
    {
      "id": "infection-precautions-02",
      "bankVersion": "1.2.0",
      "skillId": "infection-precautions",
      "unitId": "protection-and-regulation",
      "subskillLabel": "Differentiating local wound inflammation from systemic sepsis deterioration",
      "objective": "Distinguish localized infection cues from a pattern of systemic deterioration.",
      "stem": "Three days after abdominal surgery, a patient's incision drains cloudy fluid. Earlier today the patient received an oral NSAID, and temperature is now 37.3 °C, but respiratory rate rose to 26 breaths/min, blood pressure fell to 88/54 mm Hg, urine output is scant, and the patient is newly confused. What is your priority conclusion and action?",
      "choices": [
        {
          "id": "infection-precautions-02-a",
          "label": "A",
          "text": "Treat the temperature with another antipyretic and reassess at rounds."
        },
        {
          "id": "infection-precautions-02-b",
          "label": "B",
          "text": "Manage a localized infection with incision care and routine vital signs."
        },
        {
          "id": "infection-precautions-02-c",
          "label": "C",
          "text": "Check the white count and culture results before escalating the change."
        },
        {
          "id": "infection-precautions-02-d",
          "label": "D",
          "text": "Activate the sepsis response for suspected infection with organ dysfunction."
        }
      ],
      "correctChoiceId": "infection-precautions-02-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "infection-precautions-02-b": "An NSAID can suppress fever while systemic organ dysfunction progresses; hypotension, tachypnea, oliguria, and new confusion are never merely local findings.",
        "infection-precautions-02-c": "Delaying escalation for lab values when clinical organ dysfunction is already evident delays life-saving sepsis treatment.",
        "infection-precautions-02-d": "Suspected infection paired with new confusion, hypotension, tachypnea, and low urine output indicates possible sepsis requiring immediate escalation and protocol care, even without a high fever.",
        "infection-precautions-02-a": "The temperature is 37.3 °C. Treating the temperature again would delay care for falling pressure, new confusion and low urine output."
      },
      "sourceLessonPath": "N1 Learning Library/protection-and-regulation/inflammation-and-infection.md",
      "sourceSectionHeading": "Worked example — the wound is only part of the assessment",
      "lessonId": "protection-and-regulation/inflammation-and-infection",
      "roundKey": "detective-recognize-deterioration-with-infection",
      "studyCuePrompt": "Compare the wound with the changes in urine, pressure and attention. Why would another temperature reading be insufficient?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — the wound is only part of the assessment"
    },
    {
      "id": "postoperative-care-01",
      "bankVersion": "1.2.0",
      "skillId": "postoperative-care",
      "unitId": "protection-and-regulation",
      "subskillLabel": "Prioritizing airway and ventilation in early PACU recovery",
      "objective": "Identify the finding that needs immediate reassessment after anesthesia.",
      "stem": "Ten minutes after arriving in the PACU and receiving an IV opioid, a patient on supplemental oxygen via nasal cannula has an SpO2 of 96%. When asked about pain, the patient wakes briefly, whispers “it hurts,” drifts back off mid-sentence, and has soft snoring with 8 shallow breaths/min. What should you do first?",
      "choices": [
        {
          "id": "postoperative-care-01-a",
          "label": "A",
          "text": "Check the airway and breathing and get urgent help for slow, shallow breaths."
        },
        {
          "id": "postoperative-care-01-b",
          "label": "B",
          "text": "Start incentive spirometry and assess the response before calling for help."
        },
        {
          "id": "postoperative-care-01-c",
          "label": "C",
          "text": "Allow 30 minutes of rest before repeating the sedation and pain scores."
        },
        {
          "id": "postoperative-care-01-d",
          "label": "D",
          "text": "Give a small additional opioid dose based on the oxygen saturation."
        }
      ],
      "correctChoiceId": "postoperative-care-01-a",
      "safetyCriticalChoiceIds": [
        "postoperative-care-01-d"
      ],
      "safetyRationale": "Giving another opioid to a patient drifting off mid-sentence with snoring and 8 shallow breaths/min risks respiratory arrest.",
      "rationales": {
        "postoperative-care-01-d": "Supplemental oxygen can delay a drop in SpO2 while CO2 rises; adding another opioid to a sedated, hypoventilating patient can precipitate respiratory arrest.",
        "postoperative-care-01-a": "Snoring, shallow bradypnea, and drifting off mid-sentence point to airway narrowing and ventilatory depression requiring immediate airway/breathing assessment, holding sedatives, and urgent help.",
        "postoperative-care-01-b": "An incentive spirometer requires an alert, cooperative patient and cannot treat acute opioid-induced ventilatory depression.",
        "postoperative-care-01-c": "Leaving a sedated, hypoventilating PACU patient unassessed risks progressive hypercapnia and arrest."
      },
      "sourceLessonPath": "N1 Learning Library/protection-and-regulation/postoperative-priorities.md",
      "sourceSectionHeading": "Listen through a whole breathing cycle",
      "lessonId": "protection-and-regulation/postoperative-priorities",
      "roundKey": "priority-pacu-arrival",
      "studyCuePrompt": "Listen for obstruction, then assess rate and depth. Explain what extra oxygen can hide after an opioid.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Listen through a whole breathing cycle"
    },
    {
      "id": "postoperative-care-02",
      "bankVersion": "1.2.0",
      "skillId": "postoperative-care",
      "unitId": "protection-and-regulation",
      "subskillLabel": "Responding immediately to abdominal wound evisceration",
      "objective": "Identify an incision complication and the first action that fits the scenario.",
      "stem": "After a strong cough on postoperative day 3, a patient with a midline abdominal incision says, “Something just gave way.” When you lift the dressing, the wound edges have separated and a loop of bowel is visible protruding through the opening. You stay with the patient and summon emergency surgical help. How should you protect the exposed tissue?",
      "choices": [
        {
          "id": "postoperative-care-02-a",
          "label": "A",
          "text": "Help the patient sit upright in a chair and coach deep breathing."
        },
        {
          "id": "postoperative-care-02-b",
          "label": "B",
          "text": "Guide the bowel back into the incision and tape the edges together."
        },
        {
          "id": "postoperative-care-02-c",
          "label": "C",
          "text": "Ease strain on the incision and cover the bowel with sterile gauze moistened with saline."
        },
        {
          "id": "postoperative-care-02-d",
          "label": "D",
          "text": "Apply a dry pressure dressing and secure it over the exposed bowel."
        }
      ],
      "correctChoiceId": "postoperative-care-02-c",
      "safetyCriticalChoiceIds": [
        "postoperative-care-02-b"
      ],
      "safetyRationale": "Attempting to push protruding abdominal organs back into an eviscerated wound can cause severe bowel trauma, ischemia, and contamination.",
      "rationales": {
        "postoperative-care-02-b": "Never push protruding organs back into the wound; doing so risks bowel perforation, vascular injury, and peritoneal contamination.",
        "postoperative-care-02-c": "Protrusion of internal organs is evisceration, a surgical emergency. Stay with the patient, summon emergency surgical help, protect exposed tissue with sterile saline-moistened dressings, reduce strain, and monitor vital signs.",
        "postoperative-care-02-d": "Dry gauze can adhere to exposed tissue. Pressure can injure the bowel. Keep the tissue moist and protected while help arrives.",
        "postoperative-care-02-a": "Sitting upright increases intra-abdominal pressure on the separated incision rather than reducing strain."
      },
      "sourceLessonPath": "N1 Learning Library/protection-and-regulation/postoperative-priorities.md",
      "sourceSectionHeading": "When the incision changes after transfer",
      "lessonId": "protection-and-regulation/postoperative-priorities",
      "roundKey": "priority-after-a-cough",
      "studyCuePrompt": "Distinguish separation of the wound edges from protrusion of organs. What must you protect while help is coming?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. When the incision changes after transfer"
    },
    {
      "id": "prenatal-monitoring-01",
      "bankVersion": "1.2.0",
      "skillId": "prenatal-monitoring",
      "unitId": "maternal-newborn-reproduction",
      "subskillLabel": "Interpreting prenatal screening versus diagnostic confirmation",
      "objective": "Interpret a screening result and identify what it can tell the patient.",
      "stem": "A pregnant patient at 13 weeks calls the clinic distressed after seeing a “high-risk” cell-free DNA (NIPT) screening result in the patient portal and asks, “Does this mean my baby definitely has this chromosome condition?” What is the most accurate nursing explanation?",
      "choices": [
        {
          "id": "prenatal-monitoring-01-a",
          "label": "A",
          "text": "“A nonstress test later in pregnancy can confirm this chromosome condition.”"
        },
        {
          "id": "prenatal-monitoring-01-b",
          "label": "B",
          "text": "“This result confirms the condition because the test samples fetal blood directly.”"
        },
        {
          "id": "prenatal-monitoring-01-c",
          "label": "C",
          "text": "“The chance is higher. We can review the result and discuss diagnostic testing.”"
        },
        {
          "id": "prenatal-monitoring-01-d",
          "label": "D",
          "text": "“An error in pregnancy dating explains the result, so follow-up can wait.”"
        }
      ],
      "correctChoiceId": "prenatal-monitoring-01-c",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "prenatal-monitoring-01-b": "Cell-free DNA analyzes placental DNA fragments in maternal blood and is a screening test, not a diagnostic confirmation.",
        "prenatal-monitoring-01-c": "Prenatal screening estimates likelihood rather than diagnosing a condition; follow-up includes reviewing which condition was flagged, counseling, and discussing diagnostic choices (such as CVS or amniocentesis) including the option to decline.",
        "prenatal-monitoring-01-d": "While dating errors can affect serum markers like AFP, a high-risk cell-free DNA screen still warrants proper review and counseling rather than dismissal.",
        "prenatal-monitoring-01-a": "A nonstress test evaluates current fetal heart-rate responsiveness later in pregnancy, not chromosomal diagnosis."
      },
      "sourceLessonPath": "N1 Learning Library/maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance.md",
      "sourceSectionHeading": "“The screen says high risk. What does that tell us?”",
      "lessonId": "maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance",
      "roundKey": "priority-a-screening-result",
      "studyCuePrompt": "Explain a high-risk screen in plain language. What can diagnostic testing add if the patient wants it?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. “The screen says high risk. What does that tell us?”"
    },
    {
      "id": "prenatal-monitoring-02",
      "bankVersion": "1.2.0",
      "skillId": "prenatal-monitoring",
      "unitId": "maternal-newborn-reproduction",
      "subskillLabel": "Selecting prenatal surveillance or diagnostic tests for the clinical question",
      "objective": "Choose the assessment that answers a specific prenatal monitoring question.",
      "stem": "At 34 weeks gestation, a patient's fetal heart rate baseline is 140 beats/min during a 20-minute nonstress test (NST). You see one abrupt acceleration to 158 beats/min for 18 seconds, a second rise to 160 beats/min for 10 seconds, and a third rise to 150 beats/min for 25 seconds. How should you interpret this 20-minute window and next step?",
      "choices": [
        {
          "id": "prenatal-monitoring-02-a",
          "label": "A",
          "text": "One rise qualifies. Continue monitoring and arrange follow-up as indicated."
        },
        {
          "id": "prenatal-monitoring-02-b",
          "label": "B",
          "text": "The pattern indicates a chromosome disorder. Arrange chorionic villus sampling."
        },
        {
          "id": "prenatal-monitoring-02-c",
          "label": "C",
          "text": "The baseline is within range. End the test without additional monitoring."
        },
        {
          "id": "prenatal-monitoring-02-d",
          "label": "D",
          "text": "Three rises qualify. Document a reactive test and end the monitoring period."
        }
      ],
      "correctChoiceId": "prenatal-monitoring-02-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "prenatal-monitoring-02-d": "At ≥32 weeks, each qualifying acceleration must rise at least 15 beats/min above baseline AND last at least 15 seconds; the second rise is too short (10 s) and the third rises only 10 beats/min.",
        "prenatal-monitoring-02-a": "At 34 weeks, look for two rises of at least 15 beats/min lasting at least 15 seconds each. Only the first qualifies (+18 for 18 seconds). Continue monitoring per protocol and arrange further evaluation if the pattern remains nonreactive.",
        "prenatal-monitoring-02-b": "An NST assesses current fetal oxygenation/responsiveness, not chromosomes, and CVS is an early-pregnancy diagnostic procedure.",
        "prenatal-monitoring-02-c": "A normal baseline rate alone does not satisfy reactive NST criteria when accelerations are insufficient."
      },
      "sourceLessonPath": "N1 Learning Library/maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance.md",
      "sourceSectionHeading": "Do three rises make this test reactive?",
      "lessonId": "maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance",
      "roundKey": "match-what-does-each-prenatal-test-assess",
      "studyCuePrompt": "Subtract the baseline from each peak and time each rise. Which rise misses only the duration requirement?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Do three rises make this test reactive?"
    },
    {
      "id": "pregnancy-warning-signs-01",
      "bankVersion": "1.2.0",
      "skillId": "pregnancy-warning-signs",
      "unitId": "maternal-newborn-reproduction",
      "subskillLabel": "Separating expected pregnancy adaptations from urgent warning cues",
      "objective": "Distinguish a common pregnancy symptom from a change requiring escalation.",
      "stem": "During a prenatal clinic morning, four pregnant patients at 30–33 weeks report symptoms. Which finding requires immediate obstetric escalation rather than routine comfort teaching?",
      "choices": [
        {
          "id": "pregnancy-warning-signs-01-a",
          "label": "A",
          "text": "Heartburn after dinner that improves with smaller meals and sitting upright."
        },
        {
          "id": "pregnancy-warning-signs-01-b",
          "label": "B",
          "text": "More frequent urination without burning, fever, pain, or flank tenderness."
        },
        {
          "id": "pregnancy-warning-signs-01-c",
          "label": "C",
          "text": "Dizziness when lying flat that resolves on the left side with stable vital signs."
        },
        {
          "id": "pregnancy-warning-signs-01-d",
          "label": "D",
          "text": "A marked drop in fetal movement today after a reassuring visit yesterday."
        }
      ],
      "correctChoiceId": "pregnancy-warning-signs-01-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "pregnancy-warning-signs-01-a": "Uncomplicated pregnancy heartburn relates to hormonal GI slowing and uterine pressure and can be addressed with meal/position teaching and clinician-approved options.",
        "pregnancy-warning-signs-01-b": "Painless urinary frequency without dysuria, fever, or flank pain is an expected pelvic-pressure adaptation.",
        "pregnancy-warning-signs-01-c": "Transient supine hypotension that resolves promptly on lateral positioning with normal vitals reflects vena cava compression relieved by turning.",
        "pregnancy-warning-signs-01-d": "A clear reduction in usual fetal movement warrants immediate obstetric assessment; yesterday's normal visit does not rule out a new fetal well-being problem today."
      },
      "sourceLessonPath": "N1 Learning Library/maternal-newborn-reproduction/prenatal-assessment-and-warning-signs.md",
      "sourceSectionHeading": "What are routine visits trying to catch?",
      "lessonId": "maternal-newborn-reproduction/prenatal-assessment-and-warning-signs",
      "roundKey": "symptoms-pregnancy-discomforts-and-warning-signs",
      "studyCuePrompt": "Contrast discomfort relieved by positioning with a clear reduction in usual movement. Which change cannot wait?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. What are routine visits trying to catch?"
    },
    {
      "id": "pregnancy-warning-signs-02",
      "bankVersion": "1.2.0",
      "skillId": "pregnancy-warning-signs",
      "unitId": "maternal-newborn-reproduction",
      "subskillLabel": "Escalating severe preeclampsia and acute hypertension cues",
      "objective": "Recognize a pattern of pregnancy findings that requires prompt escalation.",
      "stem": "Three days after giving birth, a patient calls reporting a throbbing headache unrelieved by rest, flashing spots in her vision, and pain under her right ribs. At urgent triage, her blood pressure is 164/112 mm Hg. What is the priority nursing action?",
      "choices": [
        {
          "id": "pregnancy-warning-signs-02-a",
          "label": "A",
          "text": "Recommend rest at home and review symptoms at the six-week postpartum visit."
        },
        {
          "id": "pregnancy-warning-signs-02-b",
          "label": "B",
          "text": "Alert the obstetric team now and repeat the pressure per emergency protocol."
        },
        {
          "id": "pregnancy-warning-signs-02-c",
          "label": "C",
          "text": "Give an antacid for the upper abdominal pain and discharge if the pain eases."
        },
        {
          "id": "pregnancy-warning-signs-02-d",
          "label": "D",
          "text": "Repeat the blood pressure in four hours before contacting the obstetric team."
        }
      ],
      "correctChoiceId": "pregnancy-warning-signs-02-b",
      "safetyCriticalChoiceIds": [
        "pregnancy-warning-signs-02-a"
      ],
      "safetyRationale": "Waiting until the postpartum visit could delay treatment of severe hypertension with neurologic symptoms, risking seizures or stroke.",
      "rationales": {
        "pregnancy-warning-signs-02-a": "Preeclampsia can begin or worsen postpartum; dismissing severe-range hypertension and organ-involvement symptoms risks stroke, eclampsia, or liver/clotting injury.",
        "pregnancy-warning-signs-02-b": "Either a systolic pressure of at least 160 or a diastolic pressure of at least 110 mm Hg is severe in this setting. Headache, visual symptoms and right upper abdominal pain raise concern for postpartum preeclampsia. Activate urgent obstetric care while repeating the pressure.",
        "pregnancy-warning-signs-02-c": "Upper abdominal pain in a hypertensive postpartum patient may reflect liver involvement rather than benign reflux.",
        "pregnancy-warning-signs-02-d": "Severe-range acute hypertension needs rapid confirmation and prompt treatment to reduce stroke risk, never a 4-hour delay."
      },
      "sourceLessonPath": "N1 Learning Library/maternal-newborn-reproduction/obstetric-emergencies.md",
      "sourceSectionHeading": "What if there is a severe headache instead?",
      "lessonId": "maternal-newborn-reproduction/obstetric-emergencies",
      "roundKey": "detective-identify-preeclampsia-warning-signs",
      "studyCuePrompt": "Recheck the severe pressure while calling for help. Which symptoms after delivery suggest organ involvement?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. What if there is a severe headache instead?"
    },
    {
      "id": "pregnancy-dating-01",
      "bankVersion": "1.2.0",
      "skillId": "pregnancy-dating",
      "unitId": "maternal-newborn-reproduction",
      "subskillLabel": "Applying Nägele's rule and interpreting gestational vs. fertilization age",
      "objective": "Interpret or convert a gestational duration using the supplied dating information.",
      "stem": "A patient with regular 28-day cycles reports that the first day of her last menstrual period (LMP) was June 12, 2026. She is also confused because her clinic chart says “8 weeks pregnant,” while she believes conception occurred about 6 weeks ago. Using the classroom calendar rule, which estimated due date and explanation are accurate?",
      "choices": [
        {
          "id": "pregnancy-dating-01-a",
          "label": "A",
          "text": "March 19, 2027. Dating from the last period explains the two-week gap."
        },
        {
          "id": "pregnancy-dating-01-b",
          "label": "B",
          "text": "September 19, 2027. Pregnancy dating begins on the day of fertilization."
        },
        {
          "id": "pregnancy-dating-01-c",
          "label": "C",
          "text": "March 5, 2027. The two-week difference suggests slower fetal growth."
        },
        {
          "id": "pregnancy-dating-01-d",
          "label": "D",
          "text": "March 19, 2027. The chart overestimates the pregnancy by two weeks."
        }
      ],
      "correctChoiceId": "pregnancy-dating-01-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "pregnancy-dating-01-a": "Subtracting 3 months from June 12 gives March 12; adding 7 days gives March 19; advancing 1 year gives March 19, 2027. Obstetric gestational age starts at LMP, roughly 2 weeks earlier than conception in a 28-day cycle.",
        "pregnancy-dating-01-b": "Nägele's rule subtracts 3 months (rather than adding 3 months), and obstetric gestational age counts from LMP rather than fertilization.",
        "pregnancy-dating-01-c": "Nägele's rule adds 7 days (not subtracts 7 days), and a 2-week difference between LMP gestational age and fertilization age is expected rather than a sign of poor growth.",
        "pregnancy-dating-01-d": "The EDD calculation is right, but the 2-week difference between gestational age and estimated conception is expected because the two clocks start at different events."
      },
      "sourceLessonPath": "N1 Learning Library/maternal-newborn-reproduction/dating-and-gtpal.md",
      "sourceSectionHeading": "Why do two charts call the same pregnancy six weeks and four weeks?",
      "lessonId": "maternal-newborn-reproduction/dating-and-gtpal",
      "roundKey": "math-convert-a-pregnancy-duration",
      "studyCuePrompt": "Show the calendar calculation. Explain why counting from the last period adds about two weeks to conception age.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Why do two charts call the same pregnancy six weeks and four weeks?"
    },
    {
      "id": "pregnancy-dating-02",
      "bankVersion": "1.2.0",
      "skillId": "pregnancy-dating",
      "unitId": "maternal-newborn-reproduction",
      "subskillLabel": "Counting pregnancies, deliveries, and living children with GTPAL",
      "objective": "Use a brief history to identify the correct GTPAL component.",
      "stem": "A patient at 26 weeks gestation shares her obstetric history: one singleton birth at 38 weeks, twin delivery at 34 weeks, and one spontaneous pregnancy loss at 11 weeks. All three children are living. Using the course term cutoff of 37 completed weeks, which GTPAL summary is correct?",
      "choices": [
        {
          "id": "pregnancy-dating-02-a",
          "label": "A",
          "text": "G4 T1 P1 A1 L2"
        },
        {
          "id": "pregnancy-dating-02-b",
          "label": "B",
          "text": "G4 T1 P2 A1 L3"
        },
        {
          "id": "pregnancy-dating-02-c",
          "label": "C",
          "text": "G4 T1 P1 A1 L3"
        },
        {
          "id": "pregnancy-dating-02-d",
          "label": "D",
          "text": "G3 T1 P1 A1 L3"
        }
      ],
      "correctChoiceId": "pregnancy-dating-02-c",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "pregnancy-dating-02-b": "Twins delivered at 34 weeks count as ONE preterm delivery event (P1), even though two children were born.",
        "pregnancy-dating-02-c": "Four total pregnancies including the current one (G4), one term delivery ≥37 weeks (T1), one preterm delivery at 34 weeks for the twins (P1), one loss before 20 weeks (A1), and three living children counted individually (L3).",
        "pregnancy-dating-02-d": "Gravidity includes the current ongoing pregnancy, making G4 rather than G3.",
        "pregnancy-dating-02-a": "Living children (L) counts each surviving child individually (1 + 2 = L3), not the number of births."
      },
      "sourceLessonPath": "N1 Learning Library/maternal-newborn-reproduction/dating-and-gtpal.md",
      "sourceSectionHeading": "Worked example — twins change the living count",
      "lessonId": "maternal-newborn-reproduction/dating-and-gtpal",
      "roundKey": "math-count-living-children",
      "studyCuePrompt": "Count pregnancies, then delivery events, then living children. Change the twins to a singleton and identify which number changes.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — twins change the living count"
    },
    {
      "id": "glucose-management-01",
      "bankVersion": "1.2.0",
      "skillId": "glucose-management",
      "unitId": "ndee",
      "subskillLabel": "Choosing safe hypoglycemia route based on alertness and swallowing",
      "objective": "Choose a first response to suspected hypoglycemia given mental status and swallowing ability.",
      "stem": "A patient with type 1 diabetes is barely able to open their eyes, mutters incoherently, and cannot safely hold a cup or follow directions. Bedside glucose is 54 mg/dL. A family member offers to help the patient sip orange juice. You call for emergency help. What should you do while help is coming?",
      "choices": [
        {
          "id": "glucose-management-01-a",
          "label": "A",
          "text": "Give orange juice by spoon and recheck the glucose in 15 minutes."
        },
        {
          "id": "glucose-management-01-b",
          "label": "B",
          "text": "Protect the airway and use IV dextrose or glucagon per protocol."
        },
        {
          "id": "glucose-management-01-c",
          "label": "C",
          "text": "Place chocolate under the tongue to provide a slower glucose source."
        },
        {
          "id": "glucose-management-01-d",
          "label": "D",
          "text": "Repeat the glucose measurement in 15 minutes before starting treatment."
        }
      ],
      "correctChoiceId": "glucose-management-01-b",
      "safetyCriticalChoiceIds": [
        "glucose-management-01-a",
        "glucose-management-01-c"
      ],
      "safetyRationale": "Giving oral liquid or solid food to a drowsy patient who cannot swallow safely creates an immediate aspiration and airway obstruction hazard.",
      "rationales": {
        "glucose-management-01-a": "Oral carbohydrates (the 15-15 rule) are safe ONLY when the patient is alert and able to swallow safely; giving juice to a drowsy patient risks aspiration.",
        "glucose-management-01-b": "Impaired alertness makes this severe hypoglycemia. Keep NPO, protect the airway, activate emergency help, and administer parenteral rescue (IV dextrose or glucagon) per protocol, then reassess glucose and mentation.",
        "glucose-management-01-c": "Placing food in the mouth of a drowsy patient is an airway hazard, and fat in chocolate slows glucose absorption even in alert patients.",
        "glucose-management-01-d": "Delaying treatment for 15 minutes in a patient with severe symptomatic hypoglycemia (54 mg/dL) risks seizures, coma, or brain injury."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/hypoglycemia-dka-and-hhs.md",
      "sourceSectionHeading": "Worked example — one reading, two decisions",
      "lessonId": "ndee/hypoglycemia-dka-and-hhs",
      "roundKey": "sequence-treat-oral-hypoglycemia",
      "studyCuePrompt": "Keep the glucose the same and change the patient’s alertness. How does that change the rescue route?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — one reading, two decisions"
    },
    {
      "id": "glucose-management-02",
      "bankVersion": "1.2.0",
      "skillId": "glucose-management",
      "unitId": "ndee",
      "subskillLabel": "Managing insulin-carbohydrate mismatch when feeding is interrupted",
      "objective": "Use an insulin order and feeding schedule to recognize a timing or interruption risk.",
      "stem": "At 11:50 a.m., a hospitalized patient with type 1 diabetes receives subcutaneous insulin lispro for lunch after a pre-meal glucose of 182 mg/dL. Ten minutes later, the patient's lunch tray is removed because an urgent procedure makes them NPO. What should you do next?",
      "choices": [
        {
          "id": "glucose-management-02-a",
          "label": "A",
          "text": "Withhold future basal insulin doses while the patient remains NPO."
        },
        {
          "id": "glucose-management-02-b",
          "label": "B",
          "text": "Use the premeal reading to defer the next glucose check until dinner."
        },
        {
          "id": "glucose-management-02-c",
          "label": "C",
          "text": "Give clear juice by mouth before transport without changing the NPO order."
        },
        {
          "id": "glucose-management-02-d",
          "label": "D",
          "text": "Check glucose now and coordinate monitoring and nonoral support with both teams."
        }
      ],
      "correctChoiceId": "glucose-management-02-d",
      "safetyCriticalChoiceIds": [
        "glucose-management-02-b"
      ],
      "safetyRationale": "Leaving rapid-acting mealtime insulin unmonitored after meal cancellation risks severe hypoglycemia during NPO transport or the procedure.",
      "rationales": {
        "glucose-management-02-b": "The lecture gives lispro an onset of 5–15 minutes and a peak of 1–2 hours. The earlier glucose was measured before the dose. The drug can act even though lunch never arrives.",
        "glucose-management-02-c": "Violating NPO status before a procedure creates aspiration risk during sedation and hides critical information from the procedure team.",
        "glucose-management-02-d": "Check glucose now and tell both teams when lispro was given and that the patient ate nothing. Agree on the next glucose check and ordered IV support during transport and the procedure. Avoid oral intake while NPO.",
        "glucose-management-02-a": "Basal insulin supports ongoing insulin needs in type 1 diabetes. Withholding future doses does not address the immediate risk from lispro already given."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/insulin-and-diabetes-medicines.md",
      "sourceSectionHeading": "The lunch tray comes back untouched",
      "lessonId": "ndee/insulin-and-diabetes-medicines",
      "roundKey": "cases-an-interrupted-feeding",
      "studyCuePrompt": "Put the lispro injection, missed meal and expected peak on a timeline. What must the procedure team know now?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The lunch tray comes back untouched"
    },
    {
      "id": "fluid-balance-01",
      "bankVersion": "1.2.0",
      "skillId": "fluid-balance",
      "unitId": "ndee",
      "subskillLabel": "Recognizing hypovolemia and poor perfusion after GI fluid loss",
      "objective": "Use fluid-loss cues to identify a change in volume and perfusion.",
      "stem": "A child with two days of watery diarrhea has lost 0.8 kg since admission, has had only one scant wet diaper in 8 hours, and now has dry mucous membranes, a fast heart rate, and delayed capillary refill. Which interpretation best connects these findings?",
      "choices": [
        {
          "id": "fluid-balance-01-a",
          "label": "A",
          "text": "The child’s volume status is adequate unless sodium rises above 145 mmol/L."
        },
        {
          "id": "fluid-balance-01-b",
          "label": "B",
          "text": "The wet diaper suggests kidney perfusion is sufficient for the next shift."
        },
        {
          "id": "fluid-balance-01-c",
          "label": "C",
          "text": "The weight change suggests excess interstitial fluid requiring restriction."
        },
        {
          "id": "fluid-balance-01-d",
          "label": "D",
          "text": "GI losses have reduced circulating volume and impaired tissue perfusion."
        }
      ],
      "correctChoiceId": "fluid-balance-01-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "fluid-balance-01-c": "Falling weight, dry mucosa, and diarrhea point to fluid volume deficit rather than fluid overload.",
        "fluid-balance-01-d": "Acute weight loss, oliguria (fewer wet diapers), tachycardia, dry membranes, and delayed refill reflect hypovolemia with reduced organ perfusion—and children can deteriorate rapidly.",
        "fluid-balance-01-a": "Volume deficit can coexist with low, normal, or high serum sodium depending on the relative loss of water and salt.",
        "fluid-balance-01-b": "One scant wet diaper in 8 hours signals markedly decreased urine output, not adequate perfusion."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/volume-status-and-iv-fluids.md",
      "sourceSectionHeading": "Worked example — the weight and the intake chart disagree",
      "lessonId": "ndee/volume-status-and-iv-fluids",
      "roundKey": "detective-recognize-hypovolemia-after-gi-loss",
      "studyCuePrompt": "Connect GI losses to the pulse, wet diaper count and capillary refill. Which trends would show improved perfusion?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — the weight and the intake chart disagree"
    },
    {
      "id": "fluid-balance-02",
      "bankVersion": "1.2.0",
      "skillId": "fluid-balance",
      "unitId": "ndee",
      "subskillLabel": "Reconciling daily weight trends, I&O records, and overload cues",
      "objective": "Interpret a weight, intake, or output trend alongside new assessment findings.",
      "stem": "A patient receiving isotonic 0.9% normal saline weighed 70.0 kg yesterday morning and 71.4 kg this morning on the same scale, though the I&O record shows only +250 mL. Today the patient has new bilateral basilar crackles and mild dyspnea. What is the priority nursing interpretation and action?",
      "choices": [
        {
          "id": "fluid-balance-02-a",
          "label": "A",
          "text": "Assess breathing now and escalate suspected fluid gain with lung congestion."
        },
        {
          "id": "fluid-balance-02-b",
          "label": "B",
          "text": "Ask assistive personnel to interpret the weight change and lung findings."
        },
        {
          "id": "fluid-balance-02-c",
          "label": "C",
          "text": "Continue the infusion because isotonic saline poses little risk of lung congestion."
        },
        {
          "id": "fluid-balance-02-d",
          "label": "D",
          "text": "Base the fluid assessment on recorded intake and output and discount the weight."
        }
      ],
      "correctChoiceId": "fluid-balance-02-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "fluid-balance-02-c": "Isotonic infusions expand extracellular volume and can raise pulmonary capillary hydrostatic pressure, causing pulmonary congestion even without major cell-size shifts.",
        "fluid-balance-02-d": "Comparable daily weights (1 kg ≈ 1 L fluid) often catch fluid retention missed by incomplete I&O records (unrecorded drinks, IV flushes, insensible losses).",
        "fluid-balance-02-a": "A 1.4 kg overnight rise alongside new crackles and dyspnea indicates possible fluid overload; breathing assessment, checking the infusion, urgent escalation, and verifying weight/I&O conditions are all needed.",
        "fluid-balance-02-b": "UAP can collect weights and I&O measurements, but clinical interpretation and respiratory assessment belong to the RN."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/volume-status-and-iv-fluids.md",
      "sourceSectionHeading": "Predict how a cell will respond to an IV fluid",
      "lessonId": "ndee/volume-status-and-iv-fluids",
      "roundKey": "sort-sort-fluid-volume-findings",
      "studyCuePrompt": "Compare the weight change with recorded intake and output. Why must new dyspnea be assessed before reconciling the chart?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Predict how a cell will respond to an IV fluid"
    },
    {
      "id": "electrolyte-patterns-01",
      "bankVersion": "1.2.0",
      "skillId": "electrolyte-patterns",
      "unitId": "ndee",
      "subskillLabel": "Checking potassium clearance, ECG cues, and safe replacement",
      "objective": "Connect a potassium change to the pattern of findings and the reassessment needed.",
      "stem": "A patient with prolonged watery diarrhea had an early-morning serum potassium of 2.8 mmol/L with muscle weakness and flattened T waves plus U waves on telemetry. Before starting the ordered IV potassium chloride infusion, you notice urine output dropped sharply to 10 mL over the past 2 hours and creatinine has risen. What is the safest nursing action?",
      "choices": [
        {
          "id": "electrolyte-patterns-01-a",
          "label": "A",
          "text": "Discontinue telemetry because U waves are expected with low potassium."
        },
        {
          "id": "electrolyte-patterns-01-b",
          "label": "B",
          "text": "Give potassium by rapid IV push to correct the level before renal function worsens."
        },
        {
          "id": "electrolyte-patterns-01-c",
          "label": "C",
          "text": "Pause the planned infusion and urgently clarify the order given falling urine output."
        },
        {
          "id": "electrolyte-patterns-01-d",
          "label": "D",
          "text": "Start the prescribed infusion and report the renal changes after replacement."
        }
      ],
      "correctChoiceId": "electrolyte-patterns-01-c",
      "safetyCriticalChoiceIds": [
        "electrolyte-patterns-01-b"
      ],
      "safetyRationale": "A rapid IV push of potassium chloride can cause a lethal dysrhythmia or cardiac arrest.",
      "rationales": {
        "electrolyte-patterns-01-b": "Never give potassium chloride by IV push—rapid bolus infusion can cause lethal cardiac arrhythmia and arrest.",
        "electrolyte-patterns-01-c": "Because the kidneys excrete potassium, a new sharp drop in urine output and rising creatinine change how safely the patient can clear potassium replacement; clarify the order, repeat lab need, and rhythm monitoring promptly.",
        "electrolyte-patterns-01-d": "Low urine output and rising creatinine suggest reduced potassium clearance. Starting the original infusion without urgent review could overshoot the target.",
        "electrolyte-patterns-01-a": "Flattened T waves and prominent U waves reflect hypokalemic cardiac electrical changes that require ongoing rhythm monitoring."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/potassium-low-and-high.md",
      "sourceSectionHeading": "Before replacing potassium, can the patient clear the next dose?",
      "lessonId": "ndee/potassium-low-and-high",
      "roundKey": "symptoms-potassium-imbalances",
      "studyCuePrompt": "Explain why the rhythm argues for urgent care while the kidney findings require the replacement order to be checked again.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Before replacing potassium, can the patient clear the next dose?"
    },
    {
      "id": "electrolyte-patterns-02",
      "bankVersion": "1.2.0",
      "skillId": "electrolyte-patterns",
      "unitId": "ndee",
      "subskillLabel": "Matching rapid sodium drop and neurologic symptoms to water shifts",
      "objective": "Identify the likely electrolyte pattern using neurologic or muscular findings and the trend.",
      "stem": "A patient's serum sodium fell rapidly from 140 mmol/L yesterday to 126 mmol/L this morning. Serum osmolality is low. The patient now reports a new headache and struggles to follow simple directions. Which physiologic mechanism best explains the urgent neurologic risk?",
      "choices": [
        {
          "id": "electrolyte-patterns-02-a",
          "label": "A",
          "text": "Sodium loss signals dehydration that rapidly administered hypotonic fluid will correct."
        },
        {
          "id": "electrolyte-patterns-02-b",
          "label": "B",
          "text": "Water enters brain cells as extracellular tonicity falls, causing cerebral swelling."
        },
        {
          "id": "electrolyte-patterns-02-c",
          "label": "C",
          "text": "Water leaves brain cells as extracellular tonicity rises, causing cellular shrinkage."
        },
        {
          "id": "electrolyte-patterns-02-d",
          "label": "D",
          "text": "Low sodium blocks acetylcholine receptors, producing isolated muscle cramps."
        }
      ],
      "correctChoiceId": "electrolyte-patterns-02-b",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "electrolyte-patterns-02-b": "In acute hypotonic hyponatremia, lower extracellular solute drives water by osmosis into brain cells inside the rigid skull, risking cerebral edema, confusion, and seizures.",
        "electrolyte-patterns-02-c": "Drawing water out of brain cells occurs in hypernatremia (high extracellular sodium concentration), not hyponatremia.",
        "electrolyte-patterns-02-d": "The acute confusion and headache with a rapid drop from 140 to 126 mmol/L reflect osmotic brain swelling rather than neuromuscular junction blockade.",
        "electrolyte-patterns-02-a": "Hyponatremia measures concentration and can occur with fluid overload (e.g., heart failure) or deficit; moreover, hypotonic fluid would worsen dilute hyponatremia."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/sodium-calcium-and-magnesium.md",
      "sourceSectionHeading": "Sodium — which way did the water move?",
      "lessonId": "ndee/sodium-calcium-and-magnesium",
      "roundKey": "symptoms-sodium-imbalances",
      "studyCuePrompt": "Draw the water shift into a brain cell as sodium falls. Why do new symptoms and the speed of change matter?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Sodium — which way did the water move?"
    },
    {
      "id": "nutrition-feeding-01",
      "bankVersion": "1.2.0",
      "skillId": "nutrition-feeding",
      "unitId": "ndee",
      "subskillLabel": "Recognizing bedside aspiration cues that alter the feeding plan",
      "objective": "Recognize a bedside finding that changes whether the current feeding plan is safe.",
      "stem": "A patient recovering from a stroke receives a clear-liquid tray after a procedure. On the first sip of water, the patient coughs repeatedly and speaks with a wet, gurgly voice. A family member holds up the apple juice cup and asks if it is safer because it is clear. What is your priority response?",
      "choices": [
        {
          "id": "nutrition-feeding-01-a",
          "label": "A",
          "text": "Recline the patient to 15 degrees to slow the passage of fluid."
        },
        {
          "id": "nutrition-feeding-01-b",
          "label": "B",
          "text": "Offer small sips of clear apple juice through a drinking straw."
        },
        {
          "id": "nutrition-feeding-01-c",
          "label": "C",
          "text": "Stop oral intake, assess breathing, and review swallowing safety."
        },
        {
          "id": "nutrition-feeding-01-d",
          "label": "D",
          "text": "Try warm thin broth and observe for coughing with the next sip."
        }
      ],
      "correctChoiceId": "nutrition-feeding-01-c",
      "safetyCriticalChoiceIds": [
        "nutrition-feeding-01-b",
        "nutrition-feeding-01-d"
      ],
      "safetyRationale": "Continuing to give thin liquids (apple juice or thin broth) after coughing and a wet voice exposes a stroke patient to active aspiration.",
      "rationales": {
        "nutrition-feeding-01-b": "Apple juice is still a thin liquid; 'clear liquid' refers to digestive residue, not swallowing thickness, and thin liquids pose a high aspiration risk after dysphagia cues.",
        "nutrition-feeding-01-c": "Coughing and a wet voice during sips are red flags for aspiration. Stopping oral intake, checking breathing, and clarifying the IDDSI/swallowing plan protect the airway.",
        "nutrition-feeding-01-d": "Thin broth carries the same aspiration risk as water and apple juice when airway protection during swallowing is impaired.",
        "nutrition-feeding-01-a": "A low reclining position makes it harder to protect the airway. Keep the patient upright if tolerated and stop oral intake pending assessment."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/therapeutic-diets-and-feeding.md",
      "sourceSectionHeading": "The juice is clear. Will it be easier to swallow?",
      "lessonId": "ndee/therapeutic-diets-and-feeding",
      "roundKey": "priority-lunch-after-a-stroke",
      "studyCuePrompt": "Compare a clear-liquid order with a swallowing plan. What does a wet voice after one sip change?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. The juice is clear. Will it be easier to swallow?"
    },
    {
      "id": "nutrition-feeding-02",
      "bankVersion": "1.2.0",
      "skillId": "nutrition-feeding",
      "unitId": "ndee",
      "subskillLabel": "Investigating meal tolerance, chewing barriers, and weight trends",
      "objective": "Use a change in meal tolerance or intake to choose the next assessment.",
      "stem": "A postoperative adult's weight rose from 74 kg pre-op to 78 kg today with bilateral ankle edema, though their usual weight a month ago was 80 kg. At lunch, they finish only the pudding cup and leave the chicken untouched. What is the most useful next bedside assessment?",
      "choices": [
        {
          "id": "nutrition-feeding-02-a",
          "label": "A",
          "text": "Assess chewing, swallowing, intake, and weight before edema."
        },
        {
          "id": "nutrition-feeding-02-b",
          "label": "B",
          "text": "Classify nutrition status from serum albumin alone."
        },
        {
          "id": "nutrition-feeding-02-c",
          "label": "C",
          "text": "Use the current weight to decide whether to restrict calories."
        },
        {
          "id": "nutrition-feeding-02-d",
          "label": "D",
          "text": "Use the gain since surgery as evidence of nutritional recovery."
        }
      ],
      "correctChoiceId": "nutrition-feeding-02-a",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "nutrition-feeding-02-d": "Postoperative edema can mask an earlier 7.5% unintentional weight loss (80 kg to 74 kg) and ongoing poor protein intake.",
        "nutrition-feeding-02-a": "Eating only soft pudding while leaving meat points to chewing, oral/denture, or swallowing barriers; assessing mouth/swallowing safety, actual food intake, and usual weight history guides safe nutrition support.",
        "nutrition-feeding-02-b": "Postoperative inflammation and fluid shifts lower albumin and prealbumin independently of nutrition, so labs must be interpreted alongside intake, exam, and weight history.",
        "nutrition-feeding-02-c": "Fluid retention distorts the current weight. Assess the earlier weight loss and intake before deciding on calorie needs during recovery."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/nutrition-assessment-and-nutrients.md",
      "sourceSectionHeading": "At the bedside — ask what happens when she tries to eat",
      "lessonId": "ndee/nutrition-assessment-and-nutrients",
      "roundKey": "symptoms-nutrition-and-swallowing",
      "studyCuePrompt": "Explain how edema can mask tissue loss. What would you ask about chewing and swallowing before changing the diet?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. At the bedside — ask what happens when she tries to eat"
    },
    {
      "id": "elimination-01",
      "bankVersion": "1.2.0",
      "skillId": "elimination",
      "unitId": "ndee",
      "subskillLabel": "Distinguishing urinary retention/obstruction from low urine production",
      "objective": "Distinguish urinary retention from low urine production using output and assessment cues.",
      "stem": "A patient recovering from TURP with continuous bladder irrigation (CBI) has 2,400 mL of irrigant infused over the past 3 hours, but only 2,050 mL has returned to the drainage bag. The patient reports increasing suprapubic pressure, fluid is leaking around the catheter, and small clots are visible in the tubing. What do these cues indicate, and what should you do first?",
      "choices": [
        {
          "id": "elimination-01-a",
          "label": "A",
          "text": "Treat the leakage as adequate drainage and record the full 2,050 mL as urine."
        },
        {
          "id": "elimination-01-b",
          "label": "B",
          "text": "Suspect obstruction, check drainage promptly, and pause inflow per protocol."
        },
        {
          "id": "elimination-01-c",
          "label": "C",
          "text": "Record 350 mL of urine output and reassess the collection bag at shift change."
        },
        {
          "id": "elimination-01-d",
          "label": "D",
          "text": "Suspect absent kidney output and increase the irrigation rate to restore flow."
        }
      ],
      "correctChoiceId": "elimination-01-b",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "elimination-01-d": "Increasing inflow into a blocked catheter causes painful bladder overdistention and worsening bleeding rather than helping kidney output.",
        "elimination-01-a": "Fluid leaking around a catheter with falling return and suprapubic fullness signals trapped fluid/spasms from blockage—and drainage return includes irrigant, not pure urine.",
        "elimination-01-b": "The bag returned 350 mL less than went in. Pressure, leakage and clots point to impaired drainage. Follow the protocol to pause inflow, check tubing and bladder distention, and promptly involve the surgical team.",
        "elimination-01-c": "2,050 − 2,400 = −350 mL. This is a discrepancy, not 350 mL of urine. Leakage and possible retention make actual urine output uncertain."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/urinary-obstruction-and-turp.md",
      "sourceSectionHeading": "Worked example — match the two volumes to the same four hours",
      "lessonId": "ndee/urinary-obstruction-and-turp",
      "roundKey": "cases-frequent-small-leaks",
      "studyCuePrompt": "Subtract irrigant from return over the same time period. Why is a negative difference a reason to assess drainage?",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — match the two volumes to the same four hours"
    },
    {
      "id": "elimination-02",
      "bankVersion": "1.2.0",
      "skillId": "elimination",
      "unitId": "ndee",
      "subskillLabel": "Recognizing overflow stool around fecal impaction and obstruction cues",
      "objective": "Use stool pattern, distention, and history to identify what needs further assessment.",
      "stem": "Four days after hip surgery while taking scheduled opioids, an older adult has three small watery smears in the brief over one shift but has passed no substantial formed stool since before admission. They strain repeatedly and report constant rectal fullness. What should you assess and consider before treating this as simple diarrhea?",
      "choices": [
        {
          "id": "elimination-02-a",
          "label": "A",
          "text": "Give a stimulant laxative before checking for vomiting or severe abdominal pain."
        },
        {
          "id": "elimination-02-b",
          "label": "B",
          "text": "Request an antidiarrheal to limit further episodes of liquid stool."
        },
        {
          "id": "elimination-02-c",
          "label": "C",
          "text": "Record three bowel movements and discontinue the constipation regimen."
        },
        {
          "id": "elimination-02-d",
          "label": "D",
          "text": "Assess for impaction with overflow and check for signs of obstruction."
        }
      ],
      "correctChoiceId": "elimination-02-d",
      "safetyCriticalChoiceIds": [],
      "safetyRationale": "",
      "rationales": {
        "elimination-02-b": "Slowing gut motility with an antidiarrheal worsens retained hardened stool if liquid is leaking around an impaction.",
        "elimination-02-c": "Counting watery smears as three bowel movements hides persistent impaction and ongoing rectal fullness.",
        "elimination-02-d": "Small watery leaks after days without substantial stool on opioids, paired with straining and rectal fullness, strongly suggest overflow around a fecal impaction; evaluate abdomen, flatus, and obstruction red flags before treatment.",
        "elimination-02-a": "Pushing bowel contents forward with a stimulant laxative before ruling out obstruction (vomiting, severe pain, marked distention, no flatus) can worsen obstruction."
      },
      "sourceLessonPath": "N1 Learning Library/ndee/constipation-impaction-and-ostomy.md",
      "sourceSectionHeading": "Worked example — look at the pattern before treating diarrhea",
      "lessonId": "ndee/constipation-impaction-and-ostomy",
      "roundKey": "symptoms-bowel-pattern-look-alikes",
      "studyCuePrompt": "Trace how watery stool can pass around retained stool. Check for vomiting, distention and absent flatus before treating.",
      "reviewStatus": "N1 study practice · Not faculty validated",
      "reviewNotes": "Course material and rationale reviewed for study use. Worked example — look at the pattern before treating diarrhea"
    }
  ],
  "maintenancePractice": [
    {
      "unitId": "ron-bio",
      "reason": "Keep rapid prioritization sharp across changing patient baselines.",
      "lessonId": "ron-bio/clinical-judgment",
      "roundKey": "priority-a-change-since-breakfast"
    },
    {
      "unitId": "oxygen-circulation",
      "reason": "Rehearse multi-cue cardiopulmonary cases combining oxygenation and perfusion.",
      "lessonId": "oxygen-circulation/heart-failure-and-shock",
      "roundKey": "cases-more-pillows-overnight"
    },
    {
      "unitId": "neuromuscular-skeletal-sensory",
      "reason": "Stay quick on high-stakes neurovascular and sensory red flags.",
      "lessonId": "neuromuscular-skeletal-sensory/mobility-neuro-and-falls",
      "roundKey": "cases-pain-beneath-a-cast"
    },
    {
      "unitId": "protection-and-regulation",
      "reason": "Practice separating routine recovery from early postoperative deterioration.",
      "lessonId": "protection-and-regulation/postoperative-priorities",
      "roundKey": "priority-pacu-arrival"
    },
    {
      "unitId": "maternal-newborn-reproduction",
      "reason": "Reinforce urgent obstetric warning cues across antepartum and postpartum visits.",
      "lessonId": "maternal-newborn-reproduction/obstetric-emergencies",
      "roundKey": "detective-identify-preeclampsia-warning-signs"
    },
    {
      "unitId": "ndee",
      "reason": "Rehearse high-risk insulin timing and electrolyte safety checks.",
      "lessonId": "ndee/insulin-and-diabetes-medicines",
      "roundKey": "cases-an-interrupted-feeding"
    }
  ],
  "lessonCatalog": {
    "maternal-newborn-reproduction/contraception-and-preconception": {
      "id": "maternal-newborn-reproduction/contraception-and-preconception",
      "title": "Contraception, genetic risk, and preconception care",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/contraception-and-preconception.md",
      "localHref": "learning-center/maternal-newborn-reproduction/contraception-and-preconception.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--contraception-and-preconception"
    },
    "maternal-newborn-reproduction/dating-and-gtpal": {
      "id": "maternal-newborn-reproduction/dating-and-gtpal",
      "title": "Estimated due dates and GTPAL",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/dating-and-gtpal.md",
      "localHref": "learning-center/maternal-newborn-reproduction/dating-and-gtpal.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--dating-and-gtpal"
    },
    "maternal-newborn-reproduction/fetal-circulation": {
      "id": "maternal-newborn-reproduction/fetal-circulation",
      "title": "Fetal circulation and the first breath",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/fetal-circulation.md",
      "localHref": "learning-center/maternal-newborn-reproduction/fetal-circulation.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--fetal-circulation"
    },
    "maternal-newborn-reproduction/inheritance-patterns": {
      "id": "maternal-newborn-reproduction/inheritance-patterns",
      "title": "Inheritance patterns and pregnancy probabilities",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/inheritance-patterns.md",
      "localHref": "learning-center/maternal-newborn-reproduction/inheritance-patterns.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--inheritance-patterns"
    },
    "maternal-newborn-reproduction/labor-and-newborn-transition": {
      "id": "maternal-newborn-reproduction/labor-and-newborn-transition",
      "title": "Labor cues and the newborn’s first assessment",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/labor-and-newborn-transition.md",
      "localHref": "learning-center/maternal-newborn-reproduction/labor-and-newborn-transition.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--labor-and-newborn-transition"
    },
    "maternal-newborn-reproduction/menstrual-cycle-and-menopause": {
      "id": "maternal-newborn-reproduction/menstrual-cycle-and-menopause",
      "title": "Menstrual physiology, dysmenorrhea, and menopause",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/menstrual-cycle-and-menopause.md",
      "localHref": "learning-center/maternal-newborn-reproduction/menstrual-cycle-and-menopause.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--menstrual-cycle-and-menopause"
    },
    "maternal-newborn-reproduction/obstetric-emergencies": {
      "id": "maternal-newborn-reproduction/obstetric-emergencies",
      "title": "Bleeding and severe symptoms around birth",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/obstetric-emergencies.md",
      "localHref": "learning-center/maternal-newborn-reproduction/obstetric-emergencies.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--obstetric-emergencies"
    },
    "maternal-newborn-reproduction/pregnancy-signs-and-development": {
      "id": "maternal-newborn-reproduction/pregnancy-signs-and-development",
      "title": "Signs of pregnancy, including Chadwick sign",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/pregnancy-signs-and-development.md",
      "localHref": "learning-center/maternal-newborn-reproduction/pregnancy-signs-and-development.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--pregnancy-signs-and-development"
    },
    "maternal-newborn-reproduction/prenatal-assessment-and-warning-signs": {
      "id": "maternal-newborn-reproduction/prenatal-assessment-and-warning-signs",
      "title": "Prenatal assessment, adaptations, and warning signs",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/prenatal-assessment-and-warning-signs.md",
      "localHref": "learning-center/maternal-newborn-reproduction/prenatal-assessment-and-warning-signs.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--prenatal-assessment-and-warning-signs"
    },
    "maternal-newborn-reproduction/prenatal-teaching-medicines-and-feeding": {
      "id": "maternal-newborn-reproduction/prenatal-teaching-medicines-and-feeding",
      "title": "Pregnancy nutrition, medications, and preparation for birth",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/prenatal-teaching-medicines-and-feeding.md",
      "localHref": "learning-center/maternal-newborn-reproduction/prenatal-teaching-medicines-and-feeding.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--prenatal-teaching-medicines-and-feeding"
    },
    "maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance": {
      "id": "maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance",
      "title": "Prenatal screening, diagnostic tests, and fetal surveillance",
      "unitId": "maternal-newborn-reproduction",
      "source": "N1 Learning Library/maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance.md",
      "localHref": "learning-center/maternal-newborn-reproduction/prenatal-tests-and-fetal-surveillance.html",
      "hostedHref": "#learn-maternal-newborn-reproduction--prenatal-tests-and-fetal-surveillance"
    },
    "ndee/constipation-impaction-and-ostomy": {
      "id": "ndee/constipation-impaction-and-ostomy",
      "title": "Constipation, fecal impaction, and ostomy output",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/constipation-impaction-and-ostomy.md",
      "localHref": "learning-center/ndee/constipation-impaction-and-ostomy.html",
      "hostedHref": "#learn-ndee--constipation-impaction-and-ostomy"
    },
    "ndee/diabetes-over-time": {
      "id": "ndee/diabetes-over-time",
      "title": "Diabetes, daily routines and long-term complications",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/diabetes-over-time.md",
      "localHref": "learning-center/ndee/diabetes-over-time.html",
      "hostedHref": "#learn-ndee--diabetes-over-time"
    },
    "ndee/glucose-regulation-and-diabetes": {
      "id": "ndee/glucose-regulation-and-diabetes",
      "title": "Glucose regulation, diabetes types, and testing",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/glucose-regulation-and-diabetes.md",
      "localHref": "learning-center/ndee/glucose-regulation-and-diabetes.html",
      "hostedHref": "#learn-ndee--glucose-regulation-and-diabetes"
    },
    "ndee/growth-charts": {
      "id": "ndee/growth-charts",
      "title": "Reading a child’s growth chart",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/growth-charts.md",
      "localHref": "learning-center/ndee/growth-charts.html",
      "hostedHref": "#learn-ndee--growth-charts"
    },
    "ndee/hypoglycemia-dka-and-hhs": {
      "id": "ndee/hypoglycemia-dka-and-hhs",
      "title": "Hypoglycemia, DKA, and HHS",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/hypoglycemia-dka-and-hhs.md",
      "localHref": "learning-center/ndee/hypoglycemia-dka-and-hhs.html",
      "hostedHref": "#learn-ndee--hypoglycemia-dka-and-hhs"
    },
    "ndee/insulin-and-diabetes-medicines": {
      "id": "ndee/insulin-and-diabetes-medicines",
      "title": "Insulin and noninsulin medication safety",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/insulin-and-diabetes-medicines.md",
      "localHref": "learning-center/ndee/insulin-and-diabetes-medicines.html",
      "hostedHref": "#learn-ndee--insulin-and-diabetes-medicines"
    },
    "ndee/kidney-stones": {
      "id": "ndee/kidney-stones",
      "title": "Kidney stones, imaging and prevention",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/kidney-stones.md",
      "localHref": "learning-center/ndee/kidney-stones.html",
      "hostedHref": "#learn-ndee--kidney-stones"
    },
    "ndee/medication-lab-trends": {
      "id": "ndee/medication-lab-trends",
      "title": "Medication decisions when meals, ECGs or kidney function change",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/medication-lab-trends.md",
      "localHref": "learning-center/ndee/medication-lab-trends.html",
      "hostedHref": "#learn-ndee--medication-lab-trends"
    },
    "ndee/nutrition-assessment-and-nutrients": {
      "id": "ndee/nutrition-assessment-and-nutrients",
      "title": "Nutrition, growth, and bedside assessment",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/nutrition-assessment-and-nutrients.md",
      "localHref": "learning-center/ndee/nutrition-assessment-and-nutrients.html",
      "hostedHref": "#learn-ndee--nutrition-assessment-and-nutrients"
    },
    "ndee/potassium-low-and-high": {
      "id": "ndee/potassium-low-and-high",
      "title": "Hypokalemia versus hyperkalemia",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/potassium-low-and-high.md",
      "localHref": "learning-center/ndee/potassium-low-and-high.html",
      "hostedHref": "#learn-ndee--potassium-low-and-high"
    },
    "ndee/raas": {
      "id": "ndee/raas",
      "title": "RAAS, blood pressure, and potassium",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/raas.md",
      "localHref": "learning-center/ndee/raas.html",
      "hostedHref": "#learn-ndee--raas"
    },
    "ndee/sodium-calcium-and-magnesium": {
      "id": "ndee/sodium-calcium-and-magnesium",
      "title": "Sodium, calcium, and magnesium imbalances",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/sodium-calcium-and-magnesium.md",
      "localHref": "learning-center/ndee/sodium-calcium-and-magnesium.html",
      "hostedHref": "#learn-ndee--sodium-calcium-and-magnesium"
    },
    "ndee/therapeutic-diets-and-feeding": {
      "id": "ndee/therapeutic-diets-and-feeding",
      "title": "Therapeutic diets, dysphagia, and nutrition support",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/therapeutic-diets-and-feeding.md",
      "localHref": "learning-center/ndee/therapeutic-diets-and-feeding.html",
      "hostedHref": "#learn-ndee--therapeutic-diets-and-feeding"
    },
    "ndee/upper-gi-nausea-and-diarrhea": {
      "id": "ndee/upper-gi-nausea-and-diarrhea",
      "title": "GI assessment, vomiting, and diarrheal illness",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/upper-gi-nausea-and-diarrhea.md",
      "localHref": "learning-center/ndee/upper-gi-nausea-and-diarrhea.html",
      "hostedHref": "#learn-ndee--upper-gi-nausea-and-diarrhea"
    },
    "ndee/urinary-assessment-and-uti": {
      "id": "ndee/urinary-assessment-and-uti",
      "title": "Urine production, bladder emptying, and UTI",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/urinary-assessment-and-uti.md",
      "localHref": "learning-center/ndee/urinary-assessment-and-uti.html",
      "hostedHref": "#learn-ndee--urinary-assessment-and-uti"
    },
    "ndee/urinary-obstruction-and-turp": {
      "id": "ndee/urinary-obstruction-and-turp",
      "title": "Retention, stones, BPH, and post-TURP care",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/urinary-obstruction-and-turp.md",
      "localHref": "learning-center/ndee/urinary-obstruction-and-turp.html",
      "hostedHref": "#learn-ndee--urinary-obstruction-and-turp"
    },
    "ndee/volume-status-and-iv-fluids": {
      "id": "ndee/volume-status-and-iv-fluids",
      "title": "Fluid deficit, overload, and IV fluid tonicity",
      "unitId": "ndee",
      "source": "N1 Learning Library/ndee/volume-status-and-iv-fluids.md",
      "localHref": "learning-center/ndee/volume-status-and-iv-fluids.html",
      "hostedHref": "#learn-ndee--volume-status-and-iv-fluids"
    },
    "neuromuscular-skeletal-sensory/ear-infection-and-vertigo": {
      "id": "neuromuscular-skeletal-sensory/ear-infection-and-vertigo",
      "title": "Ear pain, Ménière disease, and vertigo safety",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/ear-infection-and-vertigo.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/ear-infection-and-vertigo.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--ear-infection-and-vertigo"
    },
    "neuromuscular-skeletal-sensory/eye-care-and-medications": {
      "id": "neuromuscular-skeletal-sensory/eye-care-and-medications",
      "title": "Eye assessment, drops, and postoperative care",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/eye-care-and-medications.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/eye-care-and-medications.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--eye-care-and-medications"
    },
    "neuromuscular-skeletal-sensory/hearing-and-vestibular": {
      "id": "neuromuscular-skeletal-sensory/hearing-and-vestibular",
      "title": "Hearing loss, ear assessment, and procedures",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/hearing-and-vestibular.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/hearing-and-vestibular.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--hearing-and-vestibular"
    },
    "neuromuscular-skeletal-sensory/immobility-contractures-bone": {
      "id": "neuromuscular-skeletal-sensory/immobility-contractures-bone",
      "title": "Immobility, contractures, and fragile bone",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/immobility-contractures-bone.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/immobility-contractures-bone.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--immobility-contractures-bone"
    },
    "neuromuscular-skeletal-sensory/mobility-neuro-and-falls": {
      "id": "neuromuscular-skeletal-sensory/mobility-neuro-and-falls",
      "title": "Mobility, neurovascular checks, and fall prevention",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/mobility-neuro-and-falls.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/mobility-neuro-and-falls.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--mobility-neuro-and-falls"
    },
    "neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing": {
      "id": "neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing",
      "title": "Pressure injury, wound staging, and healing",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/pressure-injury-and-wound-healing.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--pressure-injury-and-wound-healing"
    },
    "neuromuscular-skeletal-sensory/protecting-vision": {
      "id": "neuromuscular-skeletal-sensory/protecting-vision",
      "title": "Protecting vision after surgery and with diabetes",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/protecting-vision.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/protecting-vision.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--protecting-vision"
    },
    "neuromuscular-skeletal-sensory/vision-change-triage": {
      "id": "neuromuscular-skeletal-sensory/vision-change-triage",
      "title": "Vision changes and eye emergencies",
      "unitId": "neuromuscular-skeletal-sensory",
      "source": "N1 Learning Library/neuromuscular-skeletal-sensory/vision-change-triage.md",
      "localHref": "learning-center/neuromuscular-skeletal-sensory/vision-change-triage.html",
      "hostedHref": "#learn-neuromuscular-skeletal-sensory--vision-change-triage"
    },
    "oxygen-circulation/anemia-and-oxygen-carrying": {
      "id": "oxygen-circulation/anemia-and-oxygen-carrying",
      "title": "Iron-deficiency and macrocytic anemia",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/anemia-and-oxygen-carrying.md",
      "localHref": "learning-center/oxygen-circulation/anemia-and-oxygen-carrying.html",
      "hostedHref": "#learn-oxygen-circulation--anemia-and-oxygen-carrying"
    },
    "oxygen-circulation/blood-gases": {
      "id": "oxygen-circulation/blood-gases",
      "title": "Why breathing changes blood pH",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/blood-gases.md",
      "localHref": "learning-center/oxygen-circulation/blood-gases.html",
      "hostedHref": "#learn-oxygen-circulation--blood-gases"
    },
    "oxygen-circulation/ecg-sinus-rhythms": {
      "id": "oxygen-circulation/ecg-sinus-rhythms",
      "title": "Reading the three sinus rhythms",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/ecg-sinus-rhythms.md",
      "localHref": "learning-center/oxygen-circulation/ecg-sinus-rhythms.html",
      "hostedHref": "#learn-oxygen-circulation--ecg-sinus-rhythms"
    },
    "oxygen-circulation/heart-failure-and-shock": {
      "id": "oxygen-circulation/heart-failure-and-shock",
      "title": "Heart failure, pulmonary edema and shock",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/heart-failure-and-shock.md",
      "localHref": "learning-center/oxygen-circulation/heart-failure-and-shock.html",
      "hostedHref": "#learn-oxygen-circulation--heart-failure-and-shock"
    },
    "oxygen-circulation/lung-sounds": {
      "id": "oxygen-circulation/lung-sounds",
      "title": "Lung sounds and the story behind them",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/lung-sounds.md",
      "localHref": "learning-center/oxygen-circulation/lung-sounds.html",
      "hostedHref": "#learn-oxygen-circulation--lung-sounds"
    },
    "oxygen-circulation/osa-upper-airway": {
      "id": "oxygen-circulation/osa-upper-airway",
      "title": "Sleep apnea and upper-airway illness",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/osa-upper-airway.md",
      "localHref": "learning-center/oxygen-circulation/osa-upper-airway.html",
      "hostedHref": "#learn-oxygen-circulation--osa-upper-airway"
    },
    "oxygen-circulation/oxygen-devices": {
      "id": "oxygen-circulation/oxygen-devices",
      "title": "Oxygen delivery and airway support",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/oxygen-devices.md",
      "localHref": "learning-center/oxygen-circulation/oxygen-devices.html",
      "hostedHref": "#learn-oxygen-circulation--oxygen-devices"
    },
    "oxygen-circulation/oxygen-pathway": {
      "id": "oxygen-circulation/oxygen-pathway",
      "title": "Ventilation, diffusion, transport, and perfusion",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/oxygen-pathway.md",
      "localHref": "learning-center/oxygen-circulation/oxygen-pathway.html",
      "hostedHref": "#learn-oxygen-circulation--oxygen-pathway"
    },
    "oxygen-circulation/pressure-and-diuretics": {
      "id": "oxygen-circulation/pressure-and-diuretics",
      "title": "Blood pressure medicines, diuretics and potassium",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/pressure-and-diuretics.md",
      "localHref": "learning-center/oxygen-circulation/pressure-and-diuretics.html",
      "hostedHref": "#learn-oxygen-circulation--pressure-and-diuretics"
    },
    "oxygen-circulation/pump-and-pressure": {
      "id": "oxygen-circulation/pump-and-pressure",
      "title": "The cardiac pump, blood pressure, and tissue perfusion",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/pump-and-pressure.md",
      "localHref": "learning-center/oxygen-circulation/pump-and-pressure.html",
      "hostedHref": "#learn-oxygen-circulation--pump-and-pressure"
    },
    "oxygen-circulation/rate-and-conduction": {
      "id": "oxygen-circulation/rate-and-conduction",
      "title": "Beta blockers, digoxin and the PR interval",
      "unitId": "oxygen-circulation",
      "source": "N1 Learning Library/oxygen-circulation/rate-and-conduction.md",
      "localHref": "learning-center/oxygen-circulation/rate-and-conduction.html",
      "hostedHref": "#learn-oxygen-circulation--rate-and-conduction"
    },
    "protection-and-regulation/asepsis-isolation-and-ppe": {
      "id": "protection-and-regulation/asepsis-isolation-and-ppe",
      "title": "Asepsis, the chain of infection, and PPE",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/asepsis-isolation-and-ppe.md",
      "localHref": "learning-center/protection-and-regulation/asepsis-isolation-and-ppe.html",
      "hostedHref": "#learn-protection-and-regulation--asepsis-isolation-and-ppe"
    },
    "protection-and-regulation/bleeding-and-anticoagulants": {
      "id": "protection-and-regulation/bleeding-and-anticoagulants",
      "title": "Warfarin, heparin and aspirin at the bedside",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/bleeding-and-anticoagulants.md",
      "localHref": "learning-center/protection-and-regulation/bleeding-and-anticoagulants.html",
      "hostedHref": "#learn-protection-and-regulation--bleeding-and-anticoagulants"
    },
    "protection-and-regulation/immune-defenses": {
      "id": "protection-and-regulation/immune-defenses",
      "title": "Innate, adaptive, active, and passive immunity",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/immune-defenses.md",
      "localHref": "learning-center/protection-and-regulation/immune-defenses.html",
      "hostedHref": "#learn-protection-and-regulation--immune-defenses"
    },
    "protection-and-regulation/immune-problems": {
      "id": "protection-and-regulation/immune-problems",
      "title": "When immunity is weak, misdirected or excessive",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/immune-problems.md",
      "localHref": "learning-center/protection-and-regulation/immune-problems.html",
      "hostedHref": "#learn-protection-and-regulation--immune-problems"
    },
    "protection-and-regulation/inflammation-and-infection": {
      "id": "protection-and-regulation/inflammation-and-infection",
      "title": "Inflammation, infection, and lab trends",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/inflammation-and-infection.md",
      "localHref": "learning-center/protection-and-regulation/inflammation-and-infection.html",
      "hostedHref": "#learn-protection-and-regulation--inflammation-and-infection"
    },
    "protection-and-regulation/lab-trends": {
      "id": "protection-and-regulation/lab-trends",
      "title": "Reading CBC, clotting and kidney results together",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/lab-trends.md",
      "localHref": "learning-center/protection-and-regulation/lab-trends.html",
      "hostedHref": "#learn-protection-and-regulation--lab-trends"
    },
    "protection-and-regulation/pain-and-reversal": {
      "id": "protection-and-regulation/pain-and-reversal",
      "title": "Pain medicines, sedation and reversal",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/pain-and-reversal.md",
      "localHref": "learning-center/protection-and-regulation/pain-and-reversal.html",
      "hostedHref": "#learn-protection-and-regulation--pain-and-reversal"
    },
    "protection-and-regulation/postoperative-priorities": {
      "id": "protection-and-regulation/postoperative-priorities",
      "title": "PACU assessment and postoperative complications",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/postoperative-priorities.md",
      "localHref": "learning-center/protection-and-regulation/postoperative-priorities.html",
      "hostedHref": "#learn-protection-and-regulation--postoperative-priorities"
    },
    "protection-and-regulation/stress-and-adaptation": {
      "id": "protection-and-regulation/stress-and-adaptation",
      "title": "Stress, adaptation, and homeostasis",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/stress-and-adaptation.md",
      "localHref": "learning-center/protection-and-regulation/stress-and-adaptation.html",
      "hostedHref": "#learn-protection-and-regulation--stress-and-adaptation"
    },
    "protection-and-regulation/surgery-and-anesthesia": {
      "id": "protection-and-regulation/surgery-and-anesthesia",
      "title": "Perioperative care and anesthesia risks",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/surgery-and-anesthesia.md",
      "localHref": "learning-center/protection-and-regulation/surgery-and-anesthesia.html",
      "hostedHref": "#learn-protection-and-regulation--surgery-and-anesthesia"
    },
    "protection-and-regulation/vaccination-and-immunization": {
      "id": "protection-and-regulation/vaccination-and-immunization",
      "title": "Vaccination, immune protection, and nursing checks",
      "unitId": "protection-and-regulation",
      "source": "N1 Learning Library/protection-and-regulation/vaccination-and-immunization.md",
      "localHref": "learning-center/protection-and-regulation/vaccination-and-immunization.html",
      "hostedHref": "#learn-protection-and-regulation--vaccination-and-immunization"
    },
    "ron-bio/clinical-judgment": {
      "id": "ron-bio/clinical-judgment",
      "title": "Nursing process, clinical judgment, and priorities",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/clinical-judgment.md",
      "localHref": "learning-center/ron-bio/clinical-judgment.html",
      "hostedHref": "#learn-ron-bio--clinical-judgment"
    },
    "ron-bio/communication-and-documentation": {
      "id": "ron-bio/communication-and-documentation",
      "title": "Therapeutic communication, SBAR, and charting",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/communication-and-documentation.md",
      "localHref": "learning-center/ron-bio/communication-and-documentation.html",
      "hostedHref": "#learn-ron-bio--communication-and-documentation"
    },
    "ron-bio/coverage-and-quality": {
      "id": "ron-bio/coverage-and-quality",
      "title": "Who pays for care and who checks its quality?",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/coverage-and-quality.md",
      "localHref": "learning-center/ron-bio/coverage-and-quality.html",
      "hostedHref": "#learn-ron-bio--coverage-and-quality"
    },
    "ron-bio/dose-and-infusion-math": {
      "id": "ron-bio/dose-and-infusion-math",
      "title": "From pounds to a dose and an IV rate",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/dose-and-infusion-math.md",
      "localHref": "learning-center/ron-bio/dose-and-infusion-math.html",
      "hostedHref": "#learn-ron-bio--dose-and-infusion-math"
    },
    "ron-bio/grief-palliative-hospice": {
      "id": "ron-bio/grief-palliative-hospice",
      "title": "Grief, comfort care, and care after death",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/grief-palliative-hospice.md",
      "localHref": "learning-center/ron-bio/grief-palliative-hospice.html",
      "hostedHref": "#learn-ron-bio--grief-palliative-hospice"
    },
    "ron-bio/head-to-toe": {
      "id": "ron-bio/head-to-toe",
      "title": "Head-to-toe and focused assessment",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/head-to-toe.md",
      "localHref": "learning-center/ron-bio/head-to-toe.html",
      "hostedHref": "#learn-ron-bio--head-to-toe"
    },
    "ron-bio/health-promotion-and-safety": {
      "id": "ron-bio/health-promotion-and-safety",
      "title": "Health promotion, prevention, and patient safety",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/health-promotion-and-safety.md",
      "localHref": "learning-center/ron-bio/health-promotion-and-safety.html",
      "hostedHref": "#learn-ron-bio--health-promotion-and-safety"
    },
    "ron-bio/mental-health-coping-aging": {
      "id": "ron-bio/mental-health-coping-aging",
      "title": "Mental health, coping, and changes in older adults",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/mental-health-coping-aging.md",
      "localHref": "learning-center/ron-bio/mental-health-coping-aging.html",
      "hostedHref": "#learn-ron-bio--mental-health-coping-aging"
    },
    "ron-bio/nursing-roles-and-settings": {
      "id": "ron-bio/nursing-roles-and-settings",
      "title": "Nursing roles, theories, and care settings",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/nursing-roles-and-settings.md",
      "localHref": "learning-center/ron-bio/nursing-roles-and-settings.html",
      "hostedHref": "#learn-ron-bio--nursing-roles-and-settings"
    },
    "ron-bio/oral-medication-checks": {
      "id": "ron-bio/oral-medication-checks",
      "title": "Oral medication lab and antibiotic safety",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/oral-medication-checks.md",
      "localHref": "learning-center/ron-bio/oral-medication-checks.html",
      "hostedHref": "#learn-ron-bio--oral-medication-checks"
    },
    "ron-bio/scope-ethics-delegation": {
      "id": "ron-bio/scope-ethics-delegation",
      "title": "Scope, ethics, and delegation",
      "unitId": "ron-bio",
      "source": "N1 Learning Library/ron-bio/scope-ethics-delegation.md",
      "localHref": "learning-center/ron-bio/scope-ethics-delegation.html",
      "hostedHref": "#learn-ron-bio--scope-ethics-delegation"
    }
  },
  "roundCatalog": {
    "symptoms-delirium-and-dementia": {
      "key": "symptoms-delirium-and-dementia",
      "title": "Delirium and dementia",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "symptoms-high-versus-low-blood-pressure": {
      "key": "symptoms-high-versus-low-blood-pressure",
      "title": "High versus low blood pressure",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "symptoms-left-versus-right-heart-failure": {
      "key": "symptoms-left-versus-right-heart-failure",
      "title": "Left versus right heart failure",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "symptoms-breathing-and-oxygenation": {
      "key": "symptoms-breathing-and-oxygenation",
      "title": "Breathing and oxygenation",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "symptoms-anemia-patterns": {
      "key": "symptoms-anemia-patterns",
      "title": "Anemia patterns",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "symptoms-glaucoma-and-retinal-detachment": {
      "key": "symptoms-glaucoma-and-retinal-detachment",
      "title": "Glaucoma and retinal detachment",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "symptoms-other-vision-changes": {
      "key": "symptoms-other-vision-changes",
      "title": "Other vision changes",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "symptoms-hearing-and-vertigo": {
      "key": "symptoms-hearing-and-vertigo",
      "title": "Hearing and vertigo",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "symptoms-limb-complications": {
      "key": "symptoms-limb-complications",
      "title": "Limb complications",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "symptoms-pressure-injury-staging": {
      "key": "symptoms-pressure-injury-staging",
      "title": "Pressure injury staging",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "symptoms-incision-findings": {
      "key": "symptoms-incision-findings",
      "title": "Incision findings",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "symptoms-post-op-emergencies": {
      "key": "symptoms-post-op-emergencies",
      "title": "Post-op emergencies",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "symptoms-pregnancy-discomforts-and-warning-signs": {
      "key": "symptoms-pregnancy-discomforts-and-warning-signs",
      "title": "Pregnancy discomforts and warning signs",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "symptoms-low-versus-high-blood-glucose": {
      "key": "symptoms-low-versus-high-blood-glucose",
      "title": "Low versus high blood glucose",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-dka-versus-hhs": {
      "key": "symptoms-dka-versus-hhs",
      "title": "DKA versus HHS",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-fluid-volume-deficit-and-excess": {
      "key": "symptoms-fluid-volume-deficit-and-excess",
      "title": "Fluid volume deficit and excess",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-potassium-imbalances": {
      "key": "symptoms-potassium-imbalances",
      "title": "Potassium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-calcium-imbalances": {
      "key": "symptoms-calcium-imbalances",
      "title": "Calcium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-sodium-imbalances": {
      "key": "symptoms-sodium-imbalances",
      "title": "Sodium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-magnesium-imbalances": {
      "key": "symptoms-magnesium-imbalances",
      "title": "Magnesium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-metabolic-and-respiratory-acid-base-patterns": {
      "key": "symptoms-metabolic-and-respiratory-acid-base-patterns",
      "title": "Metabolic and respiratory acid-base patterns",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-bladder-infection-kidney-infection-and-stones": {
      "key": "symptoms-bladder-infection-kidney-infection-and-stones",
      "title": "Bladder infection, kidney infection and stones",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-four-urinary-leakage-patterns": {
      "key": "symptoms-four-urinary-leakage-patterns",
      "title": "Four urinary leakage patterns",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-bowel-pattern-look-alikes": {
      "key": "symptoms-bowel-pattern-look-alikes",
      "title": "Bowel pattern look-alikes",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-nutrition-and-swallowing": {
      "key": "symptoms-nutrition-and-swallowing",
      "title": "Nutrition and swallowing",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-cardiovascular-medication-reactions": {
      "key": "symptoms-cardiovascular-medication-reactions",
      "title": "Cardiovascular medication reactions",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "symptoms-low-urine-output": {
      "key": "symptoms-low-urine-output",
      "title": "Low urine output",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "symptoms-pressure-injuries-and-common-look-alikes": {
      "key": "symptoms-pressure-injuries-and-common-look-alikes",
      "title": "Pressure injuries and common look-alikes",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-lunch-is-untouched": {
      "key": "cases-lunch-is-untouched",
      "title": "Lunch is untouched",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "cases-first-walk-of-the-morning": {
      "key": "cases-first-walk-of-the-morning",
      "title": "First walk of the morning",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "cases-more-pillows-overnight": {
      "key": "cases-more-pillows-overnight",
      "title": "More pillows overnight",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "cases-quiet-after-pain-relief": {
      "key": "cases-quiet-after-pain-relief",
      "title": "Quiet after pain relief",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "cases-stairs-are-getting-harder": {
      "key": "cases-stairs-are-getting-harder",
      "title": "Stairs are getting harder",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "cases-a-painful-red-eye": {
      "key": "cases-a-painful-red-eye",
      "title": "A painful red eye",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-a-change-in-the-kitchen": {
      "key": "cases-a-change-in-the-kitchen",
      "title": "A change in the kitchen",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-vertigo-feels-different": {
      "key": "cases-vertigo-feels-different",
      "title": "Vertigo feels different",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-pain-beneath-a-cast": {
      "key": "cases-pain-beneath-a-cast",
      "title": "Pain beneath a cast",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-the-heel-at-handoff": {
      "key": "cases-the-heel-at-handoff",
      "title": "The heel at handoff",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-a-sudden-pull": {
      "key": "cases-a-sudden-pull",
      "title": "A sudden pull",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "cases-changes-during-anesthesia": {
      "key": "cases-changes-during-anesthesia",
      "title": "Changes during anesthesia",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "cases-headache-at-33-weeks": {
      "key": "cases-headache-at-33-weeks",
      "title": "Headache at 33 weeks",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "cases-an-interrupted-feeding": {
      "key": "cases-an-interrupted-feeding",
      "title": "An interrupted feeding",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-breathing-slows-during-treatment": {
      "key": "cases-breathing-slows-during-treatment",
      "title": "Breathing slows during treatment",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-after-repeated-vomiting": {
      "key": "cases-after-repeated-vomiting",
      "title": "After repeated vomiting",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-a-rhythm-change": {
      "key": "cases-a-rhythm-change",
      "title": "A rhythm change",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-tingling-after-neck-surgery": {
      "key": "cases-tingling-after-neck-surgery",
      "title": "Tingling after neck surgery",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-confusion-after-surgery": {
      "key": "cases-confusion-after-surgery",
      "title": "Confusion after surgery",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-reflexes-disappear": {
      "key": "cases-reflexes-disappear",
      "title": "Reflexes disappear",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-the-blood-gas-changed": {
      "key": "cases-the-blood-gas-changed",
      "title": "The blood gas changed",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-flank-pain-with-chills": {
      "key": "cases-flank-pain-with-chills",
      "title": "Flank pain with chills",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-frequent-small-leaks": {
      "key": "cases-frequent-small-leaks",
      "title": "Frequent small leaks",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-only-liquid-stool": {
      "key": "cases-only-liquid-stool",
      "title": "Only liquid stool",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-a-change-during-lunch": {
      "key": "cases-a-change-during-lunch",
      "title": "A change during lunch",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-morning-heart-medicines": {
      "key": "cases-morning-heart-medicines",
      "title": "Morning heart medicines",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "cases-a-nearly-empty-bladder": {
      "key": "cases-a-nearly-empty-bladder",
      "title": "A nearly empty bladder",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "cases-a-dark-patch-under-the-boot": {
      "key": "cases-a-dark-patch-under-the-boot",
      "title": "A dark patch under the boot",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-the-allergy-field": {
      "key": "cases-the-allergy-field",
      "title": "The allergy field",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "cases-two-rate-control-orders": {
      "key": "cases-two-rate-control-orders",
      "title": "Two rate-control orders",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "cases-a-new-eye-prescription": {
      "key": "cases-a-new-eye-prescription",
      "title": "A new eye prescription",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "cases-a-reassuring-inr": {
      "key": "cases-a-reassuring-inr",
      "title": "A reassuring INR?",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "cases-medication-reconciliation-at-ten-weeks": {
      "key": "cases-medication-reconciliation-at-ten-weeks",
      "title": "Medication reconciliation at ten weeks",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "cases-vomiting-before-contrast": {
      "key": "cases-vomiting-before-contrast",
      "title": "Vomiting before contrast",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "match-ethics-at-the-bedside": {
      "key": "match-ethics-at-the-bedside",
      "title": "Ethics at the bedside",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "match-communication-and-coping": {
      "key": "match-communication-and-coping",
      "title": "Communication and coping",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "match-what-part-of-oxygenation-changed": {
      "key": "match-what-part-of-oxygenation-changed",
      "title": "What part of oxygenation changed?",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "match-heart-mechanics-and-ecg": {
      "key": "match-heart-mechanics-and-ecg",
      "title": "Heart mechanics and ECG",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "match-recognize-the-eye-condition": {
      "key": "match-recognize-the-eye-condition",
      "title": "Recognize the eye condition",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "match-which-assessment-fits": {
      "key": "match-which-assessment-fits",
      "title": "Which assessment fits?",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "match-find-the-immune-mechanism": {
      "key": "match-find-the-immune-mechanism",
      "title": "Find the immune mechanism",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "match-read-the-inflammation-terms": {
      "key": "match-read-the-inflammation-terms",
      "title": "Read the inflammation terms",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "match-recognize-the-pregnancy-signs": {
      "key": "match-recognize-the-pregnancy-signs",
      "title": "Recognize the pregnancy signs",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "match-what-does-each-prenatal-test-assess": {
      "key": "match-what-does-each-prenatal-test-assess",
      "title": "What does each prenatal test assess?",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "match-know-the-insulin-classes": {
      "key": "match-know-the-insulin-classes",
      "title": "Know the insulin classes",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "match-read-urinary-symptoms": {
      "key": "match-read-urinary-symptoms",
      "title": "Read urinary symptoms",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "sort-identify-the-type-of-assessment-data": {
      "key": "sort-identify-the-type-of-assessment-data",
      "title": "Identify the type of assessment data",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "sort-compare-delirium-with-dementia": {
      "key": "sort-compare-delirium-with-dementia",
      "title": "Compare delirium with dementia",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "sort-distinguish-breath-sounds-from-delivery-devices": {
      "key": "sort-distinguish-breath-sounds-from-delivery-devices",
      "title": "Distinguish breath sounds from delivery devices",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "sort-sort-the-anemia-cues": {
      "key": "sort-sort-the-anemia-cues",
      "title": "Sort the anemia cues",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "sort-stage-pressure-injuries": {
      "key": "sort-stage-pressure-injuries",
      "title": "Stage pressure injuries",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "sort-separate-outer-and-middle-ear-clues": {
      "key": "sort-separate-outer-and-middle-ear-clues",
      "title": "Separate outer and middle ear clues",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "sort-select-the-isolation-category": {
      "key": "sort-select-the-isolation-category",
      "title": "Select the isolation category",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "sort-local-or-systemic": {
      "key": "sort-local-or-systemic",
      "title": "Local or systemic?",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "sort-classify-pregnancy-findings": {
      "key": "sort-classify-pregnancy-findings",
      "title": "Classify pregnancy findings",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "sort-expected-or-report-promptly": {
      "key": "sort-expected-or-report-promptly",
      "title": "Expected or report promptly?",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "sort-sort-fluid-volume-findings": {
      "key": "sort-sort-fluid-volume-findings",
      "title": "Sort fluid-volume findings",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "sort-localize-urinary-findings": {
      "key": "sort-localize-urinary-findings",
      "title": "Localize urinary findings",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "sequence-apply-adpie": {
      "key": "sequence-apply-adpie",
      "title": "Apply ADPIE",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "sequence-build-an-sbar": {
      "key": "sequence-build-an-sbar",
      "title": "Build an SBAR",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "sequence-read-one-ecg-complex": {
      "key": "sequence-read-one-ecg-complex",
      "title": "Read one ECG complex",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "sequence-practice-the-incentive-spirometer": {
      "key": "sequence-practice-the-incentive-spirometer",
      "title": "Practice the incentive spirometer",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "sequence-walk-with-a-cane": {
      "key": "sequence-walk-with-a-cane",
      "title": "Walk with a cane",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "sequence-follow-wound-repair": {
      "key": "sequence-follow-wound-repair",
      "title": "Follow wound repair",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "sequence-trace-the-chain-of-infection": {
      "key": "sequence-trace-the-chain-of-infection",
      "title": "Trace the chain of infection",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "sequence-order-the-stress-stages": {
      "key": "sequence-order-the-stress-stages",
      "title": "Order the stress stages",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "sequence-respond-to-supine-hypotension": {
      "key": "sequence-respond-to-supine-hypotension",
      "title": "Respond to supine hypotension",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "sequence-read-the-next-prenatal-step": {
      "key": "sequence-read-the-next-prenatal-step",
      "title": "Read the next prenatal step",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "sequence-assess-the-abdomen": {
      "key": "sequence-assess-the-abdomen",
      "title": "Assess the abdomen",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "sequence-treat-oral-hypoglycemia": {
      "key": "sequence-treat-oral-hypoglycemia",
      "title": "Treat oral hypoglycemia",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "math-estimate-map": {
      "key": "math-estimate-map",
      "title": "Estimate MAP",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "math-calculate-cardiac-output": {
      "key": "math-calculate-cardiac-output",
      "title": "Calculate cardiac output",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "math-estimate-a-second-map": {
      "key": "math-estimate-a-second-map",
      "title": "Estimate a second MAP",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "math-convert-a-pregnancy-duration": {
      "key": "math-convert-a-pregnancy-duration",
      "title": "Convert a pregnancy duration",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "math-count-living-children": {
      "key": "math-count-living-children",
      "title": "Count living children",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "math-calculate-net-fluid-balance": {
      "key": "math-calculate-net-fluid-balance",
      "title": "Calculate net fluid balance",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "math-calculate-hourly-urine-output": {
      "key": "math-calculate-hourly-urine-output",
      "title": "Calculate hourly urine output",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "math-calculate-a-daily-weight-change": {
      "key": "math-calculate-a-daily-weight-change",
      "title": "Calculate a daily weight change",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "clusters-roles-in-patient-care": {
      "key": "clusters-roles-in-patient-care",
      "title": "Roles in patient care",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "clusters-oxygenation-at-the-bedside": {
      "key": "clusters-oxygenation-at-the-bedside",
      "title": "Oxygenation at the bedside",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "clusters-separate-four-eye-problems": {
      "key": "clusters-separate-four-eye-problems",
      "title": "Separate four eye problems",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "clusters-how-the-body-defends-itself": {
      "key": "clusters-how-the-body-defends-itself",
      "title": "How the body defends itself",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "clusters-recognize-four-prenatal-assessments": {
      "key": "clusters-recognize-four-prenatal-assessments",
      "title": "Recognize four prenatal assessments",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "clusters-read-clinical-cue-clusters": {
      "key": "clusters-read-clinical-cue-clusters",
      "title": "Read clinical cue clusters",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "detective-spot-possible-delirium": {
      "key": "detective-spot-possible-delirium",
      "title": "Spot possible delirium",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "detective-check-tissue-perfusion": {
      "key": "detective-check-tissue-perfusion",
      "title": "Check tissue perfusion",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "detective-find-pressure-injury-risk": {
      "key": "detective-find-pressure-injury-risk",
      "title": "Find pressure injury risk",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "detective-recognize-deterioration-with-infection": {
      "key": "detective-recognize-deterioration-with-infection",
      "title": "Recognize deterioration with infection",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "detective-identify-preeclampsia-warning-signs": {
      "key": "detective-identify-preeclampsia-warning-signs",
      "title": "Identify preeclampsia warning signs",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "detective-recognize-hypovolemia-after-gi-loss": {
      "key": "detective-recognize-hypovolemia-after-gi-loss",
      "title": "Recognize hypovolemia after GI loss",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "priority-four-call-lights": {
      "key": "priority-four-call-lights",
      "title": "Four call lights",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "priority-a-change-since-breakfast": {
      "key": "priority-a-change-since-breakfast",
      "title": "A change since breakfast",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "priority-waiting-for-transport": {
      "key": "priority-waiting-for-transport",
      "title": "Waiting for transport",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "priority-a-quieter-room": {
      "key": "priority-a-quieter-room",
      "title": "A quieter room",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "priority-reservoir-empties": {
      "key": "priority-reservoir-empties",
      "title": "Reservoir empties",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "priority-an-unexpected-99": {
      "key": "priority-an-unexpected-99",
      "title": "An unexpected 99%",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "priority-a-change-in-vision": {
      "key": "priority-a-change-in-vision",
      "title": "A change in vision",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "priority-heel-at-risk": {
      "key": "priority-heel-at-risk",
      "title": "Heel at risk",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "priority-during-a-transfer": {
      "key": "priority-during-a-transfer",
      "title": "During a transfer",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "priority-pacu-arrival": {
      "key": "priority-pacu-arrival",
      "title": "PACU arrival",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "priority-a-damp-field": {
      "key": "priority-a-damp-field",
      "title": "A damp field",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "priority-after-a-cough": {
      "key": "priority-after-a-cough",
      "title": "After a cough",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "priority-during-the-prenatal-exam": {
      "key": "priority-during-the-prenatal-exam",
      "title": "During the prenatal exam",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "priority-headache-at-32-weeks": {
      "key": "priority-headache-at-32-weeks",
      "title": "Headache at 32 weeks",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "priority-a-screening-result": {
      "key": "priority-a-screening-result",
      "title": "A screening result",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "priority-before-lunch": {
      "key": "priority-before-lunch",
      "title": "Before lunch",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "priority-replacing-potassium": {
      "key": "priority-replacing-potassium",
      "title": "Replacing potassium",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "priority-lunch-after-a-stroke": {
      "key": "priority-lunch-after-a-stroke",
      "title": "Lunch after a stroke",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-comes-before-planning-care-for-a-stable-patient-with-a-new-complaint": {
      "key": "recall-what-comes-before-planning-care-for-a-stable-patient-with-a-new-complaint",
      "title": "What comes before planning care for a stable patient with a new complaint?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-after-an-intervention-how-do-you-decide-if-it-worked": {
      "key": "recall-after-an-intervention-how-do-you-decide-if-it-worked",
      "title": "After an intervention, how do you decide if it worked?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-does-adpie-stand-for": {
      "key": "recall-what-does-adpie-stand-for",
      "title": "What does ADPIE stand for?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-subjective-and-objective-data-differ": {
      "key": "recall-how-do-subjective-and-objective-data-differ",
      "title": "How do subjective and objective data differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-makes-a-nursing-goal-measurable": {
      "key": "recall-what-makes-a-nursing-goal-measurable",
      "title": "What makes a nursing goal measurable?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-are-the-six-clinical-judgment-steps": {
      "key": "recall-what-are-the-six-clinical-judgment-steps",
      "title": "What are the six clinical judgment steps?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-does-a-nursing-diagnosis-differ-from-a-medical-diagnosis": {
      "key": "recall-how-does-a-nursing-diagnosis-differ-from-a-medical-diagnosis",
      "title": "How does a nursing diagnosis differ from a medical diagnosis?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-which-patient-should-you-assess-first-stable-scheduled-care-or-new-respiratory-distress": {
      "key": "recall-which-patient-should-you-assess-first-stable-scheduled-care-or-new-respiratory-distress",
      "title": "Which patient should you assess first: stable scheduled care or new respiratory distress?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-which-responsibilities-stay-with-the-rn-when-a-routine-task-is-delegated": {
      "key": "recall-which-responsibilities-stay-with-the-rn-when-a-routine-task-is-delegated",
      "title": "Which responsibilities stay with the RN when a routine task is delegated?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-are-the-five-rights-of-delegation": {
      "key": "recall-what-are-the-five-rights-of-delegation",
      "title": "What are the five rights of delegation?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-information-goes-in-the-r-of-sbar": {
      "key": "recall-what-information-goes-in-the-r-of-sbar",
      "title": "What information goes in the R of SBAR?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-you-verify-a-verbal-or-telephone-order": {
      "key": "recall-how-do-you-verify-a-verbal-or-telephone-order",
      "title": "How do you verify a verbal or telephone order?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-belongs-in-an-objective-patient-record-after-a-change-in-condition": {
      "key": "recall-what-belongs-in-an-objective-patient-record-after-a-change-in-condition",
      "title": "What belongs in an objective patient record after a change in condition?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-does-a-dnr-order-change": {
      "key": "recall-what-does-a-dnr-order-change",
      "title": "What does a DNR order change?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-should-a-nurse-respond-if-a-patient-has-unresolved-questions-before-signing-procedural-consent": {
      "key": "recall-how-should-a-nurse-respond-if-a-patient-has-unresolved-questions-before-signing-procedural-consent",
      "title": "How should a nurse respond if a patient has unresolved questions before signing procedural consent?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-assault-battery-and-negligence-differ": {
      "key": "recall-how-do-assault-battery-and-negligence-differ",
      "title": "How do assault, battery and negligence differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-do-autonomy-beneficence-and-nonmaleficence-mean": {
      "key": "recall-what-do-autonomy-beneficence-and-nonmaleficence-mean",
      "title": "What do autonomy, beneficence and nonmaleficence mean?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-do-justice-fidelity-and-veracity-mean": {
      "key": "recall-what-do-justice-fidelity-and-veracity-mean",
      "title": "What do justice, fidelity and veracity mean?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-the-texas-bon-ana-code-of-ethics-and-joint-commission-differ": {
      "key": "recall-how-do-the-texas-bon-ana-code-of-ethics-and-joint-commission-differ",
      "title": "How do the Texas BON, ANA Code of Ethics and Joint Commission differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-palliative-care-and-hospice-differ": {
      "key": "recall-how-do-palliative-care-and-hospice-differ",
      "title": "How do palliative care and hospice differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-distinguishes-acute-care-ltac-rehabilitation-and-assisted-living": {
      "key": "recall-what-distinguishes-acute-care-ltac-rehabilitation-and-assisted-living",
      "title": "What distinguishes acute care, LTAC, rehabilitation and assisted living?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-an-older-adult-develops-abrupt-fluctuating-inattention-what-does-this-suggest": {
      "key": "recall-an-older-adult-develops-abrupt-fluctuating-inattention-what-does-this-suggest",
      "title": "An older adult develops abrupt fluctuating inattention. What does this suggest?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-is-the-preferred-evidence-of-pain-when-the-patient-can-communicate": {
      "key": "recall-what-is-the-preferred-evidence-of-pain-when-the-patient-can-communicate",
      "title": "What is the preferred evidence of pain when the patient can communicate?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-can-you-respond-therapeutically-to-i-m-afraid-of-what-they-might-find": {
      "key": "recall-how-can-you-respond-therapeutically-to-i-m-afraid-of-what-they-might-find",
      "title": "How can you respond therapeutically to “I’m afraid of what they might find”?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-is-the-distinction-between-projection-and-displacement": {
      "key": "recall-what-is-the-distinction-between-projection-and-displacement",
      "title": "What is the distinction between projection and displacement?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-delirium-and-dementia-typically-differ-in-onset": {
      "key": "recall-how-do-delirium-and-dementia-typically-differ-in-onset",
      "title": "How do delirium and dementia typically differ in onset?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-does-the-ku-bler-ross-model-help-describe": {
      "key": "recall-what-does-the-ku-bler-ross-model-help-describe",
      "title": "What does the Kübler-Ross model help describe?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-do-grand-middle-range-and-practice-specific-nursing-theories-differ": {
      "key": "recall-how-do-grand-middle-range-and-practice-specific-nursing-theories-differ",
      "title": "How do grand, middle-range and practice-specific nursing theories differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-are-nightingale-s-environmental-focus-and-maslow-s-first-priority-level": {
      "key": "recall-what-are-nightingale-s-environmental-focus-and-maslow-s-first-priority-level",
      "title": "What are Nightingale’s environmental focus and Maslow’s first priority level?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-is-erikson-s-late-adulthood-developmental-task": {
      "key": "recall-what-is-erikson-s-late-adulthood-developmental-task",
      "title": "What is Erikson’s late-adulthood developmental task?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-is-an-appropriate-response-when-a-patient-says-they-want-to-die-or-hurt-themselves": {
      "key": "recall-what-is-an-appropriate-response-when-a-patient-says-they-want-to-die-or-hurt-themselves",
      "title": "What is an appropriate response when a patient says they want to die or hurt themselves?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-should-the-nurse-do-when-a-capable-patient-declines-a-treatment": {
      "key": "recall-what-should-the-nurse-do-when-a-capable-patient-declines-a-treatment",
      "title": "What should the nurse do when a capable patient declines a treatment?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-how-does-coping-differ-from-a-defense-mechanism": {
      "key": "recall-how-does-coping-differ-from-a-defense-mechanism",
      "title": "How does coping differ from a defense mechanism?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-is-the-purpose-of-therapeutic-silence": {
      "key": "recall-what-is-the-purpose-of-therapeutic-silence",
      "title": "What is the purpose of therapeutic silence?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-kind-of-communication-can-help-a-patient-with-a-perceptual-disturbance": {
      "key": "recall-what-kind-of-communication-can-help-a-patient-with-a-perceptual-disturbance",
      "title": "What kind of communication can help a patient with a perceptual disturbance?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-are-priorities-during-postmortem-care": {
      "key": "recall-what-are-priorities-during-postmortem-care",
      "title": "What are priorities during postmortem care?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-does-cost-containment-mean-in-nursing": {
      "key": "recall-what-does-cost-containment-mean-in-nursing",
      "title": "What does cost containment mean in nursing?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-what-should-you-do-when-a-patient-suddenly-has-increased-work-of-breathing": {
      "key": "recall-what-should-you-do-when-a-patient-suddenly-has-increased-work-of-breathing",
      "title": "What should you do when a patient suddenly has increased work of breathing?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-do-ventilation-diffusion-perfusion-and-oxygen-transport-differ": {
      "key": "recall-how-do-ventilation-diffusion-perfusion-and-oxygen-transport-differ",
      "title": "How do ventilation, diffusion, perfusion and oxygen transport differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-do-crackles-wheezes-and-stridor-suggest": {
      "key": "recall-what-do-crackles-wheezes-and-stridor-suggest",
      "title": "What do crackles, wheezes and stridor suggest?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-can-make-a-pulse-oximeter-reading-misleading": {
      "key": "recall-what-can-make-a-pulse-oximeter-reading-misleading",
      "title": "What can make a pulse-oximeter reading misleading?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-why-can-someone-with-severe-anemia-have-a-normal-spo2": {
      "key": "recall-why-can-someone-with-severe-anemia-have-a-normal-spo2",
      "title": "Why can someone with severe anemia have a normal SpO₂?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-should-a-patient-do-with-an-incentive-spirometer": {
      "key": "recall-what-should-a-patient-do-with-an-incentive-spirometer",
      "title": "What should a patient do with an incentive spirometer?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-which-mask-gives-a-controlled-oxygen-concentration": {
      "key": "recall-which-mask-gives-a-controlled-oxygen-concentration",
      "title": "Which mask gives a controlled oxygen concentration?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-should-you-check-on-a-nonrebreather-mask-before-and-during-use": {
      "key": "recall-what-should-you-check-on-a-nonrebreather-mask-before-and-during-use",
      "title": "What should you check on a nonrebreather mask before and during use?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-do-a-nasal-cannula-and-simple-mask-differ": {
      "key": "recall-how-do-a-nasal-cannula-and-simple-mask-differ",
      "title": "How do a nasal cannula and simple mask differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-why-are-petroleum-products-and-open-flames-unsafe-with-oxygen": {
      "key": "recall-why-are-petroleum-products-and-open-flames-unsafe-with-oxygen",
      "title": "Why are petroleum products and open flames unsafe with oxygen?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-pattern-suggests-obstructive-sleep-apnea": {
      "key": "recall-what-pattern-suggests-obstructive-sleep-apnea",
      "title": "What pattern suggests obstructive sleep apnea?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-does-cpap-help-in-obstructive-sleep-apnea": {
      "key": "recall-how-does-cpap-help-in-obstructive-sleep-apnea",
      "title": "How does CPAP help in obstructive sleep apnea?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-why-might-an-infant-use-an-oxygen-hood": {
      "key": "recall-why-might-an-infant-use-an-oxygen-hood",
      "title": "Why might an infant use an oxygen hood?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-findings-point-to-poor-perfusion-when-blood-pressure-falls": {
      "key": "recall-what-findings-point-to-poor-perfusion-when-blood-pressure-falls",
      "title": "What findings point to poor perfusion when blood pressure falls?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-pattern-identifies-a-sinus-rhythm-on-a-basic-ecg": {
      "key": "recall-what-pattern-identifies-a-sinus-rhythm-on-a-basic-ecg",
      "title": "What pattern identifies a sinus rhythm on a basic ECG?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-do-you-calculate-cardiac-output": {
      "key": "recall-how-do-you-calculate-cardiac-output",
      "title": "How do you calculate cardiac output?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-do-preload-and-afterload-differ": {
      "key": "recall-how-do-preload-and-afterload-differ",
      "title": "How do preload and afterload differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-is-mean-arterial-pressure-estimated-from-a-blood-pressure": {
      "key": "recall-how-is-mean-arterial-pressure-estimated-from-a-blood-pressure",
      "title": "How is mean arterial pressure estimated from a blood pressure?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-should-you-check-when-an-unexpected-bp-reading-occurs-in-an-otherwise-stable-patient": {
      "key": "recall-what-should-you-check-when-an-unexpected-bp-reading-occurs-in-an-otherwise-stable-patient",
      "title": "What should you check when an unexpected BP reading occurs in an otherwise stable patient?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-are-adult-sinus-bradycardia-normal-sinus-rhythm-and-sinus-tachycardia-classified-by-rate": {
      "key": "recall-how-are-adult-sinus-bradycardia-normal-sinus-rhythm-and-sinus-tachycardia-classified-by-rate",
      "title": "How are adult sinus bradycardia, normal sinus rhythm and sinus tachycardia classified by rate?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-does-the-p-wave-qrs-complex-and-t-wave-represent": {
      "key": "recall-what-does-the-p-wave-qrs-complex-and-t-wave-represent",
      "title": "What does the P wave, QRS complex and T wave represent?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-is-the-nursing-priority-when-new-chest-discomfort-accompanies-dyspnea-or-poor-perfusion": {
      "key": "recall-what-is-the-nursing-priority-when-new-chest-discomfort-accompanies-dyspnea-or-poor-perfusion",
      "title": "What is the nursing priority when new chest discomfort accompanies dyspnea or poor perfusion?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-should-be-checked-before-a-bp-or-rate-lowering-drug": {
      "key": "recall-what-should-be-checked-before-a-bp-or-rate-lowering-drug",
      "title": "What should be checked before a BP- or rate-lowering drug?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-how-do-iron-deficiency-and-macrocytic-anemia-typically-differ-in-mcv": {
      "key": "recall-how-do-iron-deficiency-and-macrocytic-anemia-typically-differ-in-mcv",
      "title": "How do iron deficiency and macrocytic anemia typically differ in MCV?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-which-finding-helps-distinguish-vitamin-b12-deficiency-from-folate-deficiency": {
      "key": "recall-which-finding-helps-distinguish-vitamin-b12-deficiency-from-folate-deficiency",
      "title": "Which finding helps distinguish vitamin B12 deficiency from folate deficiency?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-teaching-can-help-with-oral-iron": {
      "key": "recall-what-teaching-can-help-with-oral-iron",
      "title": "What teaching can help with oral iron?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-adverse-effects-are-classic-for-ace-inhibitors": {
      "key": "recall-what-adverse-effects-are-classic-for-ace-inhibitors",
      "title": "What adverse effects are classic for ACE inhibitors?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-is-the-key-monitoring-distinction-between-a-loop-and-potassium-sparing-diuretic": {
      "key": "recall-what-is-the-key-monitoring-distinction-between-a-loop-and-potassium-sparing-diuretic",
      "title": "What is the key monitoring distinction between a loop and potassium-sparing diuretic?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-what-symptoms-suggest-acute-angle-closure-glaucoma": {
      "key": "recall-what-symptoms-suggest-acute-angle-closure-glaucoma",
      "title": "What symptoms suggest acute angle-closure glaucoma?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-symptoms-suggest-retinal-detachment": {
      "key": "recall-what-symptoms-suggest-retinal-detachment",
      "title": "What symptoms suggest retinal detachment?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-is-the-initial-response-to-a-chemical-splash-in-the-eye": {
      "key": "recall-what-is-the-initial-response-to-a-chemical-splash-in-the-eye",
      "title": "What is the initial response to a chemical splash in the eye?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-distinguishes-cataracts-macular-degeneration-and-open-angle-glaucoma": {
      "key": "recall-what-distinguishes-cataracts-macular-degeneration-and-open-angle-glaucoma",
      "title": "What distinguishes cataracts, macular degeneration and open-angle glaucoma?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-is-the-purpose-of-punctal-occlusion-after-eye-drops": {
      "key": "recall-what-is-the-purpose-of-punctal-occlusion-after-eye-drops",
      "title": "What is the purpose of punctal occlusion after eye drops?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-does-timolol-do-and-what-systemic-effects-can-matter": {
      "key": "recall-what-does-timolol-do-and-what-systemic-effects-can-matter",
      "title": "What does timolol do and what systemic effects can matter?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-pilocarpine-and-atropine-differ-in-their-effects-on-the-pupil": {
      "key": "recall-how-do-pilocarpine-and-atropine-differ-in-their-effects-on-the-pupil",
      "title": "How do pilocarpine and atropine differ in their effects on the pupil?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-presbyopia-myopia-and-astigmatism-differ": {
      "key": "recall-how-do-presbyopia-myopia-and-astigmatism-differ",
      "title": "How do presbyopia, myopia and astigmatism differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-findings-suggest-me-nie-re-disease-and-what-is-the-immediate-nursing-concern-during-an-attack": {
      "key": "recall-what-findings-suggest-me-nie-re-disease-and-what-is-the-immediate-nursing-concern-during-an-attack",
      "title": "What findings suggest Ménière disease and what is the immediate nursing concern during an attack?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-ear-finding-suggests-otitis-externa-rather-than-middle-ear-infection": {
      "key": "recall-what-ear-finding-suggests-otitis-externa-rather-than-middle-ear-infection",
      "title": "What ear finding suggests otitis externa rather than middle-ear infection?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-does-weber-lateralize-in-unilateral-conductive-and-sensorineural-loss": {
      "key": "recall-how-does-weber-lateralize-in-unilateral-conductive-and-sensorineural-loss",
      "title": "How does Weber lateralize in unilateral conductive and sensorineural loss?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-does-rinne-compare": {
      "key": "recall-what-does-rinne-compare",
      "title": "What does Rinne compare?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-kind-of-hearing-loss-can-otosclerosis-cause": {
      "key": "recall-what-kind-of-hearing-loss-can-otosclerosis-cause",
      "title": "What kind of hearing loss can otosclerosis cause?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-a-hearing-aid-and-cochlear-implant-differ": {
      "key": "recall-how-do-a-hearing-aid-and-cochlear-implant-differ",
      "title": "How do a hearing aid and cochlear implant differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-when-should-you-avoid-routine-ear-irrigation": {
      "key": "recall-when-should-you-avoid-routine-ear-irrigation",
      "title": "When should you avoid routine ear irrigation?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-are-common-nursing-concerns-with-meclizine-or-scopolamine": {
      "key": "recall-what-are-common-nursing-concerns-with-meclizine-or-scopolamine",
      "title": "What are common nursing concerns with meclizine or scopolamine?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-should-a-patient-usually-hold-a-cane-when-one-leg-is-weak": {
      "key": "recall-how-should-a-patient-usually-hold-a-cane-when-one-leg-is-weak",
      "title": "How should a patient usually hold a cane when one leg is weak?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-new-unilateral-leg-findings-during-immobility-raise-concern-for-dvt": {
      "key": "recall-what-new-unilateral-leg-findings-during-immobility-raise-concern-for-dvt",
      "title": "What new unilateral leg findings during immobility raise concern for DVT?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-do-the-morse-katz-and-braden-scales-assess": {
      "key": "recall-what-do-the-morse-katz-and-braden-scales-assess",
      "title": "What do the Morse, Katz, and Braden scales assess?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-should-a-fall-prevention-plan-address-at-the-bedside": {
      "key": "recall-what-should-a-fall-prevention-plan-address-at-the-bedside",
      "title": "What should a fall prevention plan address at the bedside?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-can-immobility-affect-lungs-bowels-and-muscles": {
      "key": "recall-how-can-immobility-affect-lungs-bowels-and-muscles",
      "title": "How can immobility affect lungs, bowels and muscles?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-does-a-weight-bearing-exercise-program-help-prevent-in-people-at-risk-of-osteoporosis": {
      "key": "recall-what-does-a-weight-bearing-exercise-program-help-prevent-in-people-at-risk-of-osteoporosis",
      "title": "What does a weight-bearing exercise program help prevent in people at risk of osteoporosis?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-is-dupuytren-contracture": {
      "key": "recall-what-is-dupuytren-contracture",
      "title": "What is Dupuytren contracture?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-stage-1-and-stage-2-pressure-injuries-differ": {
      "key": "recall-how-do-stage-1-and-stage-2-pressure-injuries-differ",
      "title": "How do Stage 1 and Stage 2 pressure injuries differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-distinguishes-stage-3-stage-4-and-an-unstageable-pressure-injury": {
      "key": "recall-what-distinguishes-stage-3-stage-4-and-an-unstageable-pressure-injury",
      "title": "What distinguishes Stage 3, Stage 4, and an unstageable pressure injury?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-is-the-priority-for-new-nonblanchable-skin-change-over-a-bony-prominence": {
      "key": "recall-what-is-the-priority-for-new-nonblanchable-skin-change-over-a-bony-prominence",
      "title": "What is the priority for new nonblanchable skin change over a bony prominence?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-finding-suggests-a-deep-tissue-pressure-injury": {
      "key": "recall-what-finding-suggests-a-deep-tissue-pressure-injury",
      "title": "What finding suggests a deep tissue pressure injury?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-are-the-main-wound-healing-phases": {
      "key": "recall-what-are-the-main-wound-healing-phases",
      "title": "What are the main wound-healing phases?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-primary-and-secondary-intention-differ": {
      "key": "recall-how-do-primary-and-secondary-intention-differ",
      "title": "How do primary and secondary intention differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-should-a-wound-assessment-cover": {
      "key": "recall-what-should-a-wound-assessment-cover",
      "title": "What should a wound assessment cover?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-does-friction-differ-from-shear": {
      "key": "recall-how-does-friction-differ-from-shear",
      "title": "How does friction differ from shear?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-must-you-report-after-cataract-surgery": {
      "key": "recall-what-must-you-report-after-cataract-surgery",
      "title": "What must you report after cataract surgery?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-intervention-treats-a-penetrating-object-in-the-eye-while-awaiting-specialty-care": {
      "key": "recall-what-intervention-treats-a-penetrating-object-in-the-eye-while-awaiting-specialty-care",
      "title": "What intervention treats a penetrating object in the eye while awaiting specialty care?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-does-myringotomy-with-tube-placement-aim-to-improve": {
      "key": "recall-what-does-myringotomy-with-tube-placement-aim-to-improve",
      "title": "What does myringotomy with tube placement aim to improve?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-is-the-goal-of-a-stapedectomy-in-otosclerosis": {
      "key": "recall-what-is-the-goal-of-a-stapedectomy-in-otosclerosis",
      "title": "What is the goal of a stapedectomy in otosclerosis?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-you-communicate-with-a-patient-with-hearing-difficulty": {
      "key": "recall-how-do-you-communicate-with-a-patient-with-hearing-difficulty",
      "title": "How do you communicate with a patient with hearing difficulty?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-what-should-repositioning-and-offloading-plans-take-into-account": {
      "key": "recall-what-should-repositioning-and-offloading-plans-take-into-account",
      "title": "What should repositioning and offloading plans take into account?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-how-do-innate-and-adaptive-immunity-differ": {
      "key": "recall-how-do-innate-and-adaptive-immunity-differ",
      "title": "How do innate and adaptive immunity differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-active-and-passive-immunity-differ": {
      "key": "recall-how-do-active-and-passive-immunity-differ",
      "title": "How do active and passive immunity differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-which-cells-principally-mediate-humoral-versus-cell-mediated-immunity": {
      "key": "recall-which-cells-principally-mediate-humoral-versus-cell-mediated-immunity",
      "title": "Which cells principally mediate humoral versus cell-mediated immunity?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-helper-and-cytotoxic-t-cells-differ": {
      "key": "recall-how-do-helper-and-cytotoxic-t-cells-differ",
      "title": "How do helper and cytotoxic T cells differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-are-examples-of-naturally-acquired-passive-immunity": {
      "key": "recall-what-are-examples-of-naturally-acquired-passive-immunity",
      "title": "What are examples of naturally acquired passive immunity?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-is-a-first-line-innate-barrier": {
      "key": "recall-what-is-a-first-line-innate-barrier",
      "title": "What is a first-line innate barrier?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-lymph-nodes-contribute-to-immunity": {
      "key": "recall-how-do-lymph-nodes-contribute-to-immunity",
      "title": "How do lymph nodes contribute to immunity?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-findings-suggest-local-inflammation-versus-a-systemic-change": {
      "key": "recall-what-findings-suggest-local-inflammation-versus-a-systemic-change",
      "title": "What findings suggest local inflammation versus a systemic change?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-should-crp-esr-and-wbc-be-interpreted": {
      "key": "recall-how-should-crp-esr-and-wbc-be-interpreted",
      "title": "How should CRP, ESR and WBC be interpreted?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-can-increased-vascular-permeability-produce-edema": {
      "key": "recall-how-can-increased-vascular-permeability-produce-edema",
      "title": "How can increased vascular permeability produce edema?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-does-a-left-shift-refer-to": {
      "key": "recall-what-does-a-left-shift-refer-to",
      "title": "What does a left shift refer to?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-are-the-stages-of-general-adaptation-syndrome": {
      "key": "recall-what-are-the-stages-of-general-adaptation-syndrome",
      "title": "What are the stages of general adaptation syndrome?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-responses-occur-with-the-acute-sympathetic-stress-response": {
      "key": "recall-what-responses-occur-with-the-acute-sympathetic-stress-response",
      "title": "What responses occur with the acute sympathetic stress response?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-nsaids-and-corticosteroids-differ-in-key-concerns": {
      "key": "recall-how-do-nsaids-and-corticosteroids-differ-in-key-concerns",
      "title": "How do NSAIDs and corticosteroids differ in key concerns?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-contact-droplet-and-airborne-precautions-differ": {
      "key": "recall-how-do-contact-droplet-and-airborne-precautions-differ",
      "title": "How do contact, droplet and airborne precautions differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-a-sterile-item-becomes-wet-or-drops-below-the-sterile-field-how-should-it-be-treated": {
      "key": "recall-a-sterile-item-becomes-wet-or-drops-below-the-sterile-field-how-should-it-be-treated",
      "title": "A sterile item becomes wet or drops below the sterile field. How should it be treated?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-findings-in-a-patient-with-suspected-infection-suggest-urgent-deterioration": {
      "key": "recall-what-findings-in-a-patient-with-suspected-infection-suggest-urgent-deterioration",
      "title": "What findings in a patient with suspected infection suggest urgent deterioration?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-are-the-six-links-in-the-chain-of-infection": {
      "key": "recall-what-are-the-six-links-in-the-chain-of-infection",
      "title": "What are the six links in the chain of infection?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-when-do-standard-precautions-apply": {
      "key": "recall-when-do-standard-precautions-apply",
      "title": "When do standard precautions apply?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-does-medical-asepsis-differ-from-surgical-asepsis": {
      "key": "recall-how-does-medical-asepsis-differ-from-surgical-asepsis",
      "title": "How does medical asepsis differ from surgical asepsis?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-screening-matters-before-vaccination": {
      "key": "recall-what-screening-matters-before-vaccination",
      "title": "What screening matters before vaccination?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-vaccination-and-immunization-differ": {
      "key": "recall-how-do-vaccination-and-immunization-differ",
      "title": "How do vaccination and immunization differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-is-the-first-assessment-immediately-after-anesthesia": {
      "key": "recall-what-is-the-first-assessment-immediately-after-anesthesia",
      "title": "What is the first assessment immediately after anesthesia?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-should-a-nurse-respond-to-abdominal-wound-evisceration": {
      "key": "recall-how-should-a-nurse-respond-to-abdominal-wound-evisceration",
      "title": "How should a nurse respond to abdominal wound evisceration?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-should-be-confirmed-before-transport-to-surgery": {
      "key": "recall-what-should-be-confirmed-before-transport-to-surgery",
      "title": "What should be confirmed before transport to surgery?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-why-does-the-surgical-team-do-a-time-out": {
      "key": "recall-why-does-the-surgical-team-do-a-time-out",
      "title": "Why does the surgical team do a time-out?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-complication-can-sustained-rising-end-tidal-co2-and-rigidity-during-triggering-anesthesia-suggest": {
      "key": "recall-what-complication-can-sustained-rising-end-tidal-co2-and-rigidity-during-triggering-anesthesia-suggest",
      "title": "What complication can sustained rising end-tidal CO₂ and rigidity during triggering anesthesia suggest?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-can-early-mobility-and-pulmonary-exercises-help-after-surgery": {
      "key": "recall-how-can-early-mobility-and-pulmonary-exercises-help-after-surgery",
      "title": "How can early mobility and pulmonary exercises help after surgery?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-early-postoperative-findings-suggest-bleeding": {
      "key": "recall-what-early-postoperative-findings-suggest-bleeding",
      "title": "What early postoperative findings suggest bleeding?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-pathway-produces-the-immediate-increase-in-heart-rate-during-sudden-stress": {
      "key": "recall-what-pathway-produces-the-immediate-increase-in-heart-rate-during-sudden-stress",
      "title": "What pathway produces the immediate increase in heart rate during sudden stress?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-does-the-hpa-axis-stress-response-differ-from-the-sympathetic-adrenal-medullary-response": {
      "key": "recall-how-does-the-hpa-axis-stress-response-differ-from-the-sympathetic-adrenal-medullary-response",
      "title": "How does the HPA-axis stress response differ from the sympathetic-adrenal-medullary response?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-can-noninfectious-pancreatitis-cause-systemic-inflammatory-findings": {
      "key": "recall-can-noninfectious-pancreatitis-cause-systemic-inflammatory-findings",
      "title": "Can noninfectious pancreatitis cause systemic inflammatory findings?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-neutrophils-and-macrophages-participate-in-acute-inflammation": {
      "key": "recall-how-do-neutrophils-and-macrophages-participate-in-acute-inflammation",
      "title": "How do neutrophils and macrophages participate in acute inflammation?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-what-are-two-signs-of-ineffective-coping-that-merit-follow-up": {
      "key": "recall-what-are-two-signs-of-ineffective-coping-that-merit-follow-up",
      "title": "What are two signs of ineffective coping that merit follow-up?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-how-do-you-calculate-edd-with-na-gele-s-rule": {
      "key": "recall-how-do-you-calculate-edd-with-na-gele-s-rule",
      "title": "How do you calculate EDD with Nägele’s rule?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-is-a-current-pregnancy-counted-in-gtpal": {
      "key": "recall-how-is-a-current-pregnancy-counted-in-gtpal",
      "title": "How is a current pregnancy counted in GTPAL?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-do-presumptive-probable-and-positive-pregnancy-signs-differ": {
      "key": "recall-how-do-presumptive-probable-and-positive-pregnancy-signs-differ",
      "title": "How do presumptive, probable and positive pregnancy signs differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-are-twins-counted-in-gtpal": {
      "key": "recall-how-are-twins-counted-in-gtpal",
      "title": "How are twins counted in GTPAL?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-why-is-a-positive-hcg-test-considered-a-probable-sign": {
      "key": "recall-why-is-a-positive-hcg-test-considered-a-probable-sign",
      "title": "Why is a positive hCG test considered a probable sign?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-are-examples-of-probable-pelvic-signs": {
      "key": "recall-what-are-examples-of-probable-pelvic-signs",
      "title": "What are examples of probable pelvic signs?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-does-quickening-mean-and-which-pregnancy-sign-category-does-it-fit": {
      "key": "recall-what-does-quickening-mean-and-which-pregnancy-sign-category-does-it-fit",
      "title": "What does quickening mean and which pregnancy-sign category does it fit?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-where-is-the-fundus-typically-near-20-weeks": {
      "key": "recall-where-is-the-fundus-typically-near-20-weeks",
      "title": "Where is the fundus typically near 20 weeks?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-do-you-do-if-a-pregnant-patient-gets-dizzy-or-hypotensive-when-supine": {
      "key": "recall-what-do-you-do-if-a-pregnant-patient-gets-dizzy-or-hypotensive-when-supine",
      "title": "What do you do if a pregnant patient gets dizzy or hypotensive when supine?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-which-pregnancy-symptoms-should-be-reported-promptly": {
      "key": "recall-which-pregnancy-symptoms-should-be-reported-promptly",
      "title": "Which pregnancy symptoms should be reported promptly?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-do-common-nausea-and-hyperemesis-gravidarum-differ": {
      "key": "recall-how-do-common-nausea-and-hyperemesis-gravidarum-differ",
      "title": "How do common nausea and hyperemesis gravidarum differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-is-the-usual-baseline-fetal-heart-rate-range": {
      "key": "recall-what-is-the-usual-baseline-fetal-heart-rate-range",
      "title": "What is the usual baseline fetal heart rate range?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-may-normal-pregnancy-affect-hematocrit": {
      "key": "recall-how-may-normal-pregnancy-affect-hematocrit",
      "title": "How may normal pregnancy affect hematocrit?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-is-pica-and-why-should-it-be-reported": {
      "key": "recall-what-is-pica-and-why-should-it-be-reported",
      "title": "What is pica and why should it be reported?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-can-help-uncomplicated-pregnancy-related-heartburn": {
      "key": "recall-what-can-help-uncomplicated-pregnancy-related-heartburn",
      "title": "What can help uncomplicated pregnancy-related heartburn?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-do-you-distinguish-common-urinary-frequency-from-possible-uti": {
      "key": "recall-how-do-you-distinguish-common-urinary-frequency-from-possible-uti",
      "title": "How do you distinguish common urinary frequency from possible UTI?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-do-a-prenatal-screening-test-and-a-diagnostic-test-differ": {
      "key": "recall-how-do-a-prenatal-screening-test-and-a-diagnostic-test-differ",
      "title": "How do a prenatal screening test and a diagnostic test differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-which-sampling-procedure-can-test-amniotic-fluid-for-open-neural-tube-defects": {
      "key": "recall-which-sampling-procedure-can-test-amniotic-fluid-for-open-neural-tube-defects",
      "title": "Which sampling procedure can test amniotic fluid for open neural tube defects?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-generally-makes-an-nst-reactive-at-32-weeks-or-later": {
      "key": "recall-what-generally-makes-an-nst-reactive-at-32-weeks-or-later",
      "title": "What generally makes an NST reactive at 32 weeks or later?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-are-the-four-markers-in-a-quad-screen": {
      "key": "recall-what-are-the-four-markers-in-a-quad-screen",
      "title": "What are the four markers in a quad screen?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-can-an-elevated-maternal-afp-suggest": {
      "key": "recall-what-can-an-elevated-maternal-afp-suggest",
      "title": "What can an elevated maternal AFP suggest?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-does-chorionic-villus-sampling-collect": {
      "key": "recall-what-does-chorionic-villus-sampling-collect",
      "title": "What does chorionic villus sampling collect?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-should-a-patient-report-after-an-invasive-prenatal-procedure": {
      "key": "recall-what-should-a-patient-report-after-an-invasive-prenatal-procedure",
      "title": "What should a patient report after an invasive prenatal procedure?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-why-can-accurate-dating-matter-for-serum-screening-results": {
      "key": "recall-why-can-accurate-dating-matter-for-serum-screening-results",
      "title": "Why can accurate dating matter for serum screening results?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-does-aches-flag-for-combined-hormonal-contraceptive-users": {
      "key": "recall-what-does-aches-flag-for-combined-hormonal-contraceptive-users",
      "title": "What does ACHES flag for combined hormonal contraceptive users?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-which-routine-contraceptive-method-also-helps-reduce-sti-transmission": {
      "key": "recall-which-routine-contraceptive-method-also-helps-reduce-sti-transmission",
      "title": "Which routine contraceptive method also helps reduce STI transmission?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-three-conditions-support-lactational-amenorrhea-for-contraception": {
      "key": "recall-what-three-conditions-support-lactational-amenorrhea-for-contraception",
      "title": "What three conditions support lactational amenorrhea for contraception?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-does-a-sustained-basal-body-temperature-rise-indicate": {
      "key": "recall-what-does-a-sustained-basal-body-temperature-rise-indicate",
      "title": "What does a sustained basal body temperature rise indicate?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-do-copper-and-hormonal-iuds-commonly-affect-bleeding": {
      "key": "recall-how-do-copper-and-hormonal-iuds-commonly-affect-bleeding",
      "title": "How do copper and hormonal IUDs commonly affect bleeding?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-is-menopause-typically-identified-clinically": {
      "key": "recall-how-is-menopause-typically-identified-clinically",
      "title": "How is menopause typically identified clinically?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-is-the-purpose-of-folic-acid-before-conception-and-early-in-pregnancy": {
      "key": "recall-what-is-the-purpose-of-folic-acid-before-conception-and-early-in-pregnancy",
      "title": "What is the purpose of folic acid before conception and early in pregnancy?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-is-a-key-teaching-point-about-fertility-after-stopping-depot-medroxyprogesterone": {
      "key": "recall-what-is-a-key-teaching-point-about-fertility-after-stopping-depot-medroxyprogesterone",
      "title": "What is a key teaching point about fertility after stopping depot medroxyprogesterone?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-at-32-weeks-a-patient-develops-facial-swelling-and-a-persistent-headache-what-takes-priority": {
      "key": "recall-at-32-weeks-a-patient-develops-facial-swelling-and-a-persistent-headache-what-takes-priority",
      "title": "At 32 weeks, a patient develops facial swelling and a persistent headache. What takes priority?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-does-the-fda-pregnancy-and-lactation-labeling-format-provide": {
      "key": "recall-what-does-the-fda-pregnancy-and-lactation-labeling-format-provide",
      "title": "What does the FDA pregnancy and lactation labeling format provide?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-why-should-a-pregnant-patient-check-before-taking-an-nsaid-such-as-ibuprofen": {
      "key": "recall-why-should-a-pregnant-patient-check-before-taking-an-nsaid-such-as-ibuprofen",
      "title": "Why should a pregnant patient check before taking an NSAID such as ibuprofen?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-which-common-medications-in-the-course-address-pregnancy-related-heartburn": {
      "key": "recall-which-common-medications-in-the-course-address-pregnancy-related-heartburn",
      "title": "Which common medications in the course address pregnancy-related heartburn?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-why-is-phenazopyridine-used-when-prescribed-for-urinary-symptoms": {
      "key": "recall-why-is-phenazopyridine-used-when-prescribed-for-urinary-symptoms",
      "title": "Why is phenazopyridine used when prescribed for urinary symptoms?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-is-a-basic-point-of-alcohol-and-nicotine-counseling-during-pregnancy": {
      "key": "recall-what-is-a-basic-point-of-alcohol-and-nicotine-counseling-during-pregnancy",
      "title": "What is a basic point of alcohol and nicotine counseling during pregnancy?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-what-topics-belong-in-a-preconception-visit": {
      "key": "recall-what-topics-belong-in-a-preconception-visit",
      "title": "What topics belong in a preconception visit?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-how-do-you-respond-to-hypoglycemia-when-the-patient-is-awake-and-can-swallow": {
      "key": "recall-how-do-you-respond-to-hypoglycemia-when-the-patient-is-awake-and-can-swallow",
      "title": "How do you respond to hypoglycemia when the patient is awake and can swallow?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-you-respond-to-severe-hypoglycemia-when-swallowing-is-unsafe": {
      "key": "recall-how-do-you-respond-to-severe-hypoglycemia-when-swallowing-is-unsafe",
      "title": "How do you respond to severe hypoglycemia when swallowing is unsafe?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-pattern-points-toward-dka": {
      "key": "recall-what-pattern-points-toward-dka",
      "title": "What pattern points toward DKA?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-type-1-and-type-2-diabetes-differ-physiologically": {
      "key": "recall-how-do-type-1-and-type-2-diabetes-differ-physiologically",
      "title": "How do type 1 and type 2 diabetes differ physiologically?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-are-the-three-ps-of-hyperglycemia": {
      "key": "recall-what-are-the-three-ps-of-hyperglycemia",
      "title": "What are the three Ps of hyperglycemia?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-does-hhs-typically-differ-from-dka": {
      "key": "recall-how-does-hhs-typically-differ-from-dka",
      "title": "How does HHS typically differ from DKA?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-does-a1c-measure": {
      "key": "recall-what-does-a1c-measure",
      "title": "What does A1c measure?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-long-term-complications-are-linked-with-diabetes": {
      "key": "recall-what-long-term-complications-are-linked-with-diabetes",
      "title": "What long-term complications are linked with diabetes?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-should-you-verify-immediately-before-rapid-acting-mealtime-insulin": {
      "key": "recall-what-should-you-verify-immediately-before-rapid-acting-mealtime-insulin",
      "title": "What should you verify immediately before rapid-acting mealtime insulin?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-when-mixing-compatible-regular-and-nph-insulin-what-is-the-sequence-for-drawing-them-up": {
      "key": "recall-when-mixing-compatible-regular-and-nph-insulin-what-is-the-sequence-for-drawing-them-up",
      "title": "When mixing compatible regular and NPH insulin, what is the sequence for drawing them up?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-insulin-is-clear-and-short-acting": {
      "key": "recall-which-insulin-is-clear-and-short-acting",
      "title": "Which insulin is clear and short acting?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-common-insulin-is-intermediate-acting-and-cloudy": {
      "key": "recall-which-common-insulin-is-intermediate-acting-and-cloudy",
      "title": "Which common insulin is intermediate acting and cloudy?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-the-role-of-long-acting-basal-insulin": {
      "key": "recall-what-is-the-role-of-long-acting-basal-insulin",
      "title": "What is the role of long-acting basal insulin?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-common-oral-class-can-cause-hypoglycemia-by-promoting-insulin-release": {
      "key": "recall-which-common-oral-class-can-cause-hypoglycemia-by-promoting-insulin-release",
      "title": "Which common oral class can cause hypoglycemia by promoting insulin release?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-do-you-review-before-metformin-use-in-someone-with-kidney-impairment-or-a-planned-contrast-study": {
      "key": "recall-what-do-you-review-before-metformin-use-in-someone-with-kidney-impairment-or-a-planned-contrast-study",
      "title": "What do you review before metformin use in someone with kidney impairment or a planned contrast study?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-should-the-patient-check-on-their-feet-every-day": {
      "key": "recall-what-should-the-patient-check-on-their-feet-every-day",
      "title": "What should the patient check on their feet every day?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-action-takes-priority-when-a-patient-coughs-or-develops-a-wet-voice-during-a-meal": {
      "key": "recall-what-action-takes-priority-when-a-patient-coughs-or-develops-a-wet-voice-during-a-meal",
      "title": "What action takes priority when a patient coughs or develops a wet voice during a meal?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-can-aspiration-risk-be-reduced-during-meals-or-enteral-feeding": {
      "key": "recall-how-can-aspiration-risk-be-reduced-during-meals-or-enteral-feeding",
      "title": "How can aspiration risk be reduced during meals or enteral feeding?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-the-difference-between-a-clear-liquid-and-full-liquid-diet": {
      "key": "recall-what-is-the-difference-between-a-clear-liquid-and-full-liquid-diet",
      "title": "What is the difference between a clear liquid and full liquid diet?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-do-protein-and-vitamin-c-support-during-wound-healing": {
      "key": "recall-what-do-protein-and-vitamin-c-support-during-wound-healing",
      "title": "What do protein and vitamin C support during wound healing?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-vitamins-are-fat-soluble": {
      "key": "recall-which-vitamins-are-fat-soluble",
      "title": "Which vitamins are fat soluble?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-iron-calcium-and-potassium-relate-to-patient-teaching": {
      "key": "recall-how-do-iron-calcium-and-potassium-relate-to-patient-teaching",
      "title": "How do iron, calcium and potassium relate to patient teaching?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-anorexia-nervosa-and-bulimia-nervosa-differ-in-the-course-objectives": {
      "key": "recall-how-do-anorexia-nervosa-and-bulimia-nervosa-differ-in-the-course-objectives",
      "title": "How do anorexia nervosa and bulimia nervosa differ in the course objectives?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-should-you-consider-when-interpreting-low-albumin": {
      "key": "recall-what-should-you-consider-when-interpreting-low-albumin",
      "title": "What should you consider when interpreting low albumin?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-fluid-volume-deficit-and-overload-typically-present": {
      "key": "recall-how-do-fluid-volume-deficit-and-overload-typically-present",
      "title": "How do fluid volume deficit and overload typically present?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-measure-best-tracks-day-to-day-fluid-change-when-obtained-consistently": {
      "key": "recall-what-measure-best-tracks-day-to-day-fluid-change-when-obtained-consistently",
      "title": "What measure best tracks day-to-day fluid change when obtained consistently?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-isotonic-hypotonic-and-hypertonic-solutions-tend-to-shift-water": {
      "key": "recall-how-do-isotonic-hypotonic-and-hypertonic-solutions-tend-to-shift-water",
      "title": "How do isotonic, hypotonic and hypertonic solutions tend to shift water?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-respiratory-findings-make-fluid-overload-urgent": {
      "key": "recall-what-respiratory-findings-make-fluid-overload-urgent",
      "title": "What respiratory findings make fluid overload urgent?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-does-raas-respond-to-reduced-renal-perfusion": {
      "key": "recall-how-does-raas-respond-to-reduced-renal-perfusion",
      "title": "How does RAAS respond to reduced renal perfusion?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-can-volume-changes-affect-hematocrit": {
      "key": "recall-how-can-volume-changes-affect-hematocrit",
      "title": "How can volume changes affect hematocrit?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-why-should-you-assess-trends-in-intake-and-output-together-with-weight": {
      "key": "recall-why-should-you-assess-trends-in-intake-and-output-together-with-weight",
      "title": "Why should you assess trends in intake and output together with weight?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-the-key-safety-rule-for-iv-potassium-replacement": {
      "key": "recall-what-is-the-key-safety-rule-for-iv-potassium-replacement",
      "title": "What is the key safety rule for IV potassium replacement?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-laboratory-changes-can-be-especially-urgent-because-of-dysrhythmia-or-seizure-risk": {
      "key": "recall-which-laboratory-changes-can-be-especially-urgent-because-of-dysrhythmia-or-seizure-risk",
      "title": "Which laboratory changes can be especially urgent because of dysrhythmia or seizure risk?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-ecg-finding-is-commonly-associated-with-hyperkalemia": {
      "key": "recall-what-ecg-finding-is-commonly-associated-with-hyperkalemia",
      "title": "What ECG finding is commonly associated with hyperkalemia?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-symptoms-can-occur-with-hypokalemia": {
      "key": "recall-what-symptoms-can-occur-with-hypokalemia",
      "title": "What symptoms can occur with hypokalemia?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-findings-suggest-low-calcium": {
      "key": "recall-what-findings-suggest-low-calcium",
      "title": "What findings suggest low calcium?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-are-the-sodium-potassium-and-total-calcium-ranges-emphasized-in-ndee-lecture-4": {
      "key": "recall-what-are-the-sodium-potassium-and-total-calcium-ranges-emphasized-in-ndee-lecture-4",
      "title": "What are the sodium, potassium and total calcium ranges emphasized in NDEE Lecture 4?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-why-may-magnesium-need-review-when-low-potassium-is-hard-to-correct": {
      "key": "recall-why-may-magnesium-need-review-when-low-potassium-is-hard-to-correct",
      "title": "Why may magnesium need review when low potassium is hard to correct?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-can-urinary-retention-be-differentiated-from-reduced-urine-production": {
      "key": "recall-how-can-urinary-retention-be-differentiated-from-reduced-urine-production",
      "title": "How can urinary retention be differentiated from reduced urine production?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-findings-in-a-patient-with-urinary-symptoms-suggest-a-possible-upper-tract-infection": {
      "key": "recall-what-findings-in-a-patient-with-urinary-symptoms-suggest-a-possible-upper-tract-infection",
      "title": "What findings in a patient with urinary symptoms suggest a possible upper-tract infection?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-do-dysuria-urgency-frequency-and-nocturia-mean": {
      "key": "recall-what-do-dysuria-urgency-frequency-and-nocturia-mean",
      "title": "What do dysuria, urgency, frequency and nocturia mean?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-the-role-of-a-postvoid-residual": {
      "key": "recall-what-is-the-role-of-a-postvoid-residual",
      "title": "What is the role of a postvoid residual?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-stress-and-urge-incontinence-differ": {
      "key": "recall-how-do-stress-and-urge-incontinence-differ",
      "title": "How do stress and urge incontinence differ?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-pattern-suggests-a-kidney-stone": {
      "key": "recall-what-pattern-suggests-a-kidney-stone",
      "title": "What pattern suggests a kidney stone?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-catheter-practices-help-prevent-cauti": {
      "key": "recall-what-catheter-practices-help-prevent-cauti",
      "title": "What catheter practices help prevent CAUTI?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-voiding-findings-can-occur-with-benign-prostatic-hyperplasia": {
      "key": "recall-what-voiding-findings-can-occur-with-benign-prostatic-hyperplasia",
      "title": "What voiding findings can occur with benign prostatic hyperplasia?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-symptoms-with-vomiting-or-diarrhea-should-raise-concern-about-hypovolemia": {
      "key": "recall-what-symptoms-with-vomiting-or-diarrhea-should-raise-concern-about-hypovolemia",
      "title": "What symptoms with vomiting or diarrhea should raise concern about hypovolemia?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-can-watery-stool-be-a-sign-of-fecal-impaction": {
      "key": "recall-how-can-watery-stool-be-a-sign-of-fecal-impaction",
      "title": "How can watery stool be a sign of fecal impaction?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-the-usual-sequence-for-abdominal-assessment": {
      "key": "recall-what-is-the-usual-sequence-for-abdominal-assessment",
      "title": "What is the usual sequence for abdominal assessment?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-a-priority-when-caring-for-acute-gastroenteritis": {
      "key": "recall-what-is-a-priority-when-caring-for-acute-gastroenteritis",
      "title": "What is a priority when caring for acute gastroenteritis?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-should-the-nurse-address-when-a-patient-is-at-risk-of-constipation": {
      "key": "recall-what-should-the-nurse-address-when-a-patient-is-at-risk-of-constipation",
      "title": "What should the nurse address when a patient is at risk of constipation?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-gi-findings-warrant-prompt-reporting": {
      "key": "recall-what-gi-findings-warrant-prompt-reporting",
      "title": "What GI findings warrant prompt reporting?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-how-do-diarrhea-and-vomiting-commonly-affect-acid-base-balance": {
      "key": "recall-how-do-diarrhea-and-vomiting-commonly-affect-acid-base-balance",
      "title": "How do diarrhea and vomiting commonly affect acid-base balance?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-for-a-small-u-100-insulin-dose-how-do-you-select-a-syringe": {
      "key": "recall-for-a-small-u-100-insulin-dose-how-do-you-select-a-syringe",
      "title": "For a small U-100 insulin dose, how do you select a syringe?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-common-examples-should-you-recognize-by-both-generic-and-brand-name-in-the-insulin-groups": {
      "key": "recall-which-common-examples-should-you-recognize-by-both-generic-and-brand-name-in-the-insulin-groups",
      "title": "Which common examples should you recognize by both generic and brand name in the insulin groups?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-does-ondansetron-treat": {
      "key": "recall-what-does-ondansetron-treat",
      "title": "What does ondansetron treat?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-does-promethazine-treat-and-what-should-you-reassess": {
      "key": "recall-what-does-promethazine-treat-and-what-should-you-reassess",
      "title": "What does promethazine treat and what should you reassess?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-dicyclomine-used-for-and-what-should-you-monitor": {
      "key": "recall-what-is-dicyclomine-used-for-and-what-should-you-monitor",
      "title": "What is dicyclomine used for and what should you monitor?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-class-includes-furosemide-lasix-and-what-should-you-monitor": {
      "key": "recall-which-class-includes-furosemide-lasix-and-what-should-you-monitor",
      "title": "Which class includes furosemide (Lasix), and what should you monitor?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-which-class-includes-metoprolol-toprol-xl-and-what-should-you-check-before-administration": {
      "key": "recall-which-class-includes-metoprolol-toprol-xl-and-what-should-you-check-before-administration",
      "title": "Which class includes metoprolol (Toprol-XL), and what should you check before administration?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-what-is-a-safe-approach-before-giving-an-antidiarrheal-for-acute-diarrhea": {
      "key": "recall-what-is-a-safe-approach-before-giving-an-antidiarrheal-for-acute-diarrhea",
      "title": "What is a safe approach before giving an antidiarrheal for acute diarrhea?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "recall-a-patient-reports-pain-of-8-10-and-has-been-awaiting-ordered-analgesia-a-second-patient-previously-oriented-now-cannot-focus-and-has-increased-work-of-breathing-who-comes-first": {
      "key": "recall-a-patient-reports-pain-of-8-10-and-has-been-awaiting-ordered-analgesia-a-second-patient-previously-oriented-now-cannot-focus-and-has-increased-work-of-breathing-who-comes-first",
      "title": "A patient reports pain of 8/10 and has been awaiting ordered analgesia. A second patient, previously oriented, now cannot focus and has increased work of breathing. Who comes first?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "core"
    },
    "recall-a-recently-postoperative-patient-is-drowsier-than-at-handoff-breathing-shallowly-and-has-a-lower-oxygen-saturation-what-should-the-nurse-do-first": {
      "key": "recall-a-recently-postoperative-patient-is-drowsier-than-at-handoff-breathing-shallowly-and-has-a-lower-oxygen-saturation-what-should-the-nurse-do-first",
      "title": "A recently postoperative patient is drowsier than at handoff, breathing shallowly, and has a lower oxygen saturation. What should the nurse do first?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "core"
    },
    "recall-one-patient-describes-a-painless-curtain-over-the-visual-field-another-reports-gradual-glare-and-cloudy-vision-over-months-which-finding-needs-urgent-evaluation-and-why": {
      "key": "recall-one-patient-describes-a-painless-curtain-over-the-visual-field-another-reports-gradual-glare-and-cloudy-vision-over-months-which-finding-needs-urgent-evaluation-and-why",
      "title": "One patient describes a painless curtain over the visual field. Another reports gradual glare and cloudy vision over months. Which finding needs urgent evaluation and why?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "core"
    },
    "recall-a-patient-with-a-suspected-surgical-site-infection-has-new-confusion-falling-blood-pressure-and-reduced-urine-output-what-matters-most": {
      "key": "recall-a-patient-with-a-suspected-surgical-site-infection-has-new-confusion-falling-blood-pressure-and-reduced-urine-output-what-matters-most",
      "title": "A patient with a suspected surgical-site infection has new confusion, falling blood pressure and reduced urine output. What matters most?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "core"
    },
    "recall-at-30-weeks-a-patient-becomes-pale-and-dizzy-while-lying-flat-what-immediate-action-fits-the-cue-and-how-can-you-tell-whether-it-helped": {
      "key": "recall-at-30-weeks-a-patient-becomes-pale-and-dizzy-while-lying-flat-what-immediate-action-fits-the-cue-and-how-can-you-tell-whether-it-helped",
      "title": "At 30 weeks, a patient becomes pale and dizzy while lying flat. What immediate action fits the cue, and how can you tell whether it helped?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "core"
    },
    "recall-a-patient-due-for-mealtime-insulin-is-shaky-and-diaphoretic-glucose-is-58-mg-dl-the-patient-is-alert-and-can-swallow-what-is-the-first-response": {
      "key": "recall-a-patient-due-for-mealtime-insulin-is-shaky-and-diaphoretic-glucose-is-58-mg-dl-the-patient-is-alert-and-can-swallow-what-is-the-first-response",
      "title": "A patient due for mealtime insulin is shaky and diaphoretic. Glucose is 58 mg/dL. The patient is alert and can swallow. What is the first response?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "core"
    },
    "hard-symptoms-delirium-and-dementia": {
      "key": "hard-symptoms-delirium-and-dementia",
      "title": "Delirium and dementia",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-symptoms-high-versus-low-blood-pressure": {
      "key": "hard-symptoms-high-versus-low-blood-pressure",
      "title": "High versus low blood pressure",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-symptoms-left-versus-right-heart-failure": {
      "key": "hard-symptoms-left-versus-right-heart-failure",
      "title": "Left versus right heart failure",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-symptoms-breathing-and-oxygenation": {
      "key": "hard-symptoms-breathing-and-oxygenation",
      "title": "Breathing and oxygenation",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-symptoms-anemia-patterns": {
      "key": "hard-symptoms-anemia-patterns",
      "title": "Anemia patterns",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-symptoms-glaucoma-and-retinal-detachment": {
      "key": "hard-symptoms-glaucoma-and-retinal-detachment",
      "title": "Glaucoma and retinal detachment",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-symptoms-other-vision-changes": {
      "key": "hard-symptoms-other-vision-changes",
      "title": "Other vision changes",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-symptoms-hearing-and-vertigo": {
      "key": "hard-symptoms-hearing-and-vertigo",
      "title": "Hearing and vertigo",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-symptoms-limb-complications": {
      "key": "hard-symptoms-limb-complications",
      "title": "Limb complications",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-symptoms-pressure-injury-staging": {
      "key": "hard-symptoms-pressure-injury-staging",
      "title": "Pressure injury staging",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-symptoms-incision-findings": {
      "key": "hard-symptoms-incision-findings",
      "title": "Incision findings",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-symptoms-post-op-emergencies": {
      "key": "hard-symptoms-post-op-emergencies",
      "title": "Post-op emergencies",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-symptoms-pregnancy-discomforts-and-warning-signs": {
      "key": "hard-symptoms-pregnancy-discomforts-and-warning-signs",
      "title": "Pregnancy discomforts and warning signs",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-symptoms-low-versus-high-blood-glucose": {
      "key": "hard-symptoms-low-versus-high-blood-glucose",
      "title": "Low versus high blood glucose",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-dka-versus-hhs": {
      "key": "hard-symptoms-dka-versus-hhs",
      "title": "DKA versus HHS",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-fluid-volume-deficit-and-excess": {
      "key": "hard-symptoms-fluid-volume-deficit-and-excess",
      "title": "Fluid volume deficit and excess",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-potassium-imbalances": {
      "key": "hard-symptoms-potassium-imbalances",
      "title": "Potassium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-calcium-imbalances": {
      "key": "hard-symptoms-calcium-imbalances",
      "title": "Calcium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-sodium-imbalances": {
      "key": "hard-symptoms-sodium-imbalances",
      "title": "Sodium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-magnesium-imbalances": {
      "key": "hard-symptoms-magnesium-imbalances",
      "title": "Magnesium imbalances",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-metabolic-and-respiratory-acid-base-patterns": {
      "key": "hard-symptoms-metabolic-and-respiratory-acid-base-patterns",
      "title": "Metabolic and respiratory acid-base patterns",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-bladder-infection-kidney-infection-and-stones": {
      "key": "hard-symptoms-bladder-infection-kidney-infection-and-stones",
      "title": "Bladder infection, kidney infection and stones",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-four-urinary-leakage-patterns": {
      "key": "hard-symptoms-four-urinary-leakage-patterns",
      "title": "Four urinary leakage patterns",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-bowel-pattern-look-alikes": {
      "key": "hard-symptoms-bowel-pattern-look-alikes",
      "title": "Bowel pattern look-alikes",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-nutrition-and-swallowing": {
      "key": "hard-symptoms-nutrition-and-swallowing",
      "title": "Nutrition and swallowing",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-cardiovascular-medication-reactions": {
      "key": "hard-symptoms-cardiovascular-medication-reactions",
      "title": "Cardiovascular medication reactions",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-symptoms-low-urine-output": {
      "key": "hard-symptoms-low-urine-output",
      "title": "Low urine output",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-symptoms-pressure-injuries-and-common-look-alikes": {
      "key": "hard-symptoms-pressure-injuries-and-common-look-alikes",
      "title": "Pressure injuries and common look-alikes",
      "mode": "symptoms",
      "modeLabel": "Symptom Match",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-lunch-is-untouched": {
      "key": "hard-cases-lunch-is-untouched",
      "title": "Lunch is untouched",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-cases-first-walk-of-the-morning": {
      "key": "hard-cases-first-walk-of-the-morning",
      "title": "First walk of the morning",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-cases-more-pillows-overnight": {
      "key": "hard-cases-more-pillows-overnight",
      "title": "More pillows overnight",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-cases-quiet-after-pain-relief": {
      "key": "hard-cases-quiet-after-pain-relief",
      "title": "Quiet after pain relief",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-cases-stairs-are-getting-harder": {
      "key": "hard-cases-stairs-are-getting-harder",
      "title": "Stairs are getting harder",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-cases-a-painful-red-eye": {
      "key": "hard-cases-a-painful-red-eye",
      "title": "A painful red eye",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-a-change-in-the-kitchen": {
      "key": "hard-cases-a-change-in-the-kitchen",
      "title": "A change in the kitchen",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-vertigo-feels-different": {
      "key": "hard-cases-vertigo-feels-different",
      "title": "Vertigo feels different",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-pain-beneath-a-cast": {
      "key": "hard-cases-pain-beneath-a-cast",
      "title": "Pain beneath a cast",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-the-heel-at-handoff": {
      "key": "hard-cases-the-heel-at-handoff",
      "title": "The heel at handoff",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-a-sudden-pull": {
      "key": "hard-cases-a-sudden-pull",
      "title": "A sudden pull",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-cases-changes-during-anesthesia": {
      "key": "hard-cases-changes-during-anesthesia",
      "title": "Changes during anesthesia",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-cases-headache-at-33-weeks": {
      "key": "hard-cases-headache-at-33-weeks",
      "title": "Headache at 33 weeks",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-cases-an-interrupted-feeding": {
      "key": "hard-cases-an-interrupted-feeding",
      "title": "An interrupted feeding",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-breathing-slows-during-treatment": {
      "key": "hard-cases-breathing-slows-during-treatment",
      "title": "Breathing slows during treatment",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-after-repeated-vomiting": {
      "key": "hard-cases-after-repeated-vomiting",
      "title": "After repeated vomiting",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-a-rhythm-change": {
      "key": "hard-cases-a-rhythm-change",
      "title": "A rhythm change",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-tingling-after-neck-surgery": {
      "key": "hard-cases-tingling-after-neck-surgery",
      "title": "Tingling after neck surgery",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-confusion-after-surgery": {
      "key": "hard-cases-confusion-after-surgery",
      "title": "Confusion after surgery",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-reflexes-disappear": {
      "key": "hard-cases-reflexes-disappear",
      "title": "Reflexes disappear",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-the-blood-gas-changed": {
      "key": "hard-cases-the-blood-gas-changed",
      "title": "The blood gas changed",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-flank-pain-with-chills": {
      "key": "hard-cases-flank-pain-with-chills",
      "title": "Flank pain with chills",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-frequent-small-leaks": {
      "key": "hard-cases-frequent-small-leaks",
      "title": "Frequent small leaks",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-only-liquid-stool": {
      "key": "hard-cases-only-liquid-stool",
      "title": "Only liquid stool",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-a-change-during-lunch": {
      "key": "hard-cases-a-change-during-lunch",
      "title": "A change during lunch",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-morning-heart-medicines": {
      "key": "hard-cases-morning-heart-medicines",
      "title": "Morning heart medicines",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-cases-a-nearly-empty-bladder": {
      "key": "hard-cases-a-nearly-empty-bladder",
      "title": "A nearly empty bladder",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-cases-a-dark-patch-under-the-boot": {
      "key": "hard-cases-a-dark-patch-under-the-boot",
      "title": "A dark patch under the boot",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-the-allergy-field": {
      "key": "hard-cases-the-allergy-field",
      "title": "The allergy field",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-cases-two-rate-control-orders": {
      "key": "hard-cases-two-rate-control-orders",
      "title": "Two rate-control orders",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-cases-a-new-eye-prescription": {
      "key": "hard-cases-a-new-eye-prescription",
      "title": "A new eye prescription",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-cases-a-reassuring-inr": {
      "key": "hard-cases-a-reassuring-inr",
      "title": "A reassuring INR?",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-cases-medication-reconciliation-at-ten-weeks": {
      "key": "hard-cases-medication-reconciliation-at-ten-weeks",
      "title": "Medication reconciliation at ten weeks",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-cases-vomiting-before-contrast": {
      "key": "hard-cases-vomiting-before-contrast",
      "title": "Vomiting before contrast",
      "mode": "cases",
      "modeLabel": "Patient Cases",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-match-focused-health-assessment-1": {
      "key": "hard-match-focused-health-assessment-1",
      "title": "Focused health assessment · 1",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-match-focused-health-assessment-2": {
      "key": "hard-match-focused-health-assessment-2",
      "title": "Focused health assessment · 2",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-match-ecg-intervals-and-cardiac-markers-1": {
      "key": "hard-match-ecg-intervals-and-cardiac-markers-1",
      "title": "ECG intervals and cardiac markers · 1",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-match-ecg-intervals-and-cardiac-markers-2": {
      "key": "hard-match-ecg-intervals-and-cardiac-markers-2",
      "title": "ECG intervals and cardiac markers · 2",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-match-tuning-fork-tests-and-eye-medications-1": {
      "key": "hard-match-tuning-fork-tests-and-eye-medications-1",
      "title": "Tuning fork tests and eye medications · 1",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-match-tuning-fork-tests-and-eye-medications-2": {
      "key": "hard-match-tuning-fork-tests-and-eye-medications-2",
      "title": "Tuning fork tests and eye medications · 2",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-match-white-cell-differential-and-inflammation-1": {
      "key": "hard-match-white-cell-differential-and-inflammation-1",
      "title": "White cell differential and inflammation · 1",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-match-white-cell-differential-and-inflammation-2": {
      "key": "hard-match-white-cell-differential-and-inflammation-2",
      "title": "White cell differential and inflammation · 2",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-match-fetal-surveillance-and-rh-care-1": {
      "key": "hard-match-fetal-surveillance-and-rh-care-1",
      "title": "Fetal surveillance and Rh care · 1",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-match-fetal-surveillance-and-rh-care-2": {
      "key": "hard-match-fetal-surveillance-and-rh-care-2",
      "title": "Fetal surveillance and Rh care · 2",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-match-glucose-emergencies-and-insulin-timing-1": {
      "key": "hard-match-glucose-emergencies-and-insulin-timing-1",
      "title": "Glucose emergencies and insulin timing · 1",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-match-glucose-emergencies-and-insulin-timing-2": {
      "key": "hard-match-glucose-emergencies-and-insulin-timing-2",
      "title": "Glucose emergencies and insulin timing · 2",
      "mode": "match",
      "modeLabel": "Match Board",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-sort-focused-health-assessment": {
      "key": "hard-sort-focused-health-assessment",
      "title": "Focused health assessment",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-sort-ecg-intervals-and-cardiac-markers": {
      "key": "hard-sort-ecg-intervals-and-cardiac-markers",
      "title": "ECG intervals and cardiac markers",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-sort-tuning-fork-tests-and-eye-medications": {
      "key": "hard-sort-tuning-fork-tests-and-eye-medications",
      "title": "Tuning fork tests and eye medications",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-sort-white-cell-differential-and-inflammation": {
      "key": "hard-sort-white-cell-differential-and-inflammation",
      "title": "White cell differential and inflammation",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-sort-fetal-surveillance-and-rh-care": {
      "key": "hard-sort-fetal-surveillance-and-rh-care",
      "title": "Fetal surveillance and Rh care",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-sort-glucose-emergencies-and-insulin-timing": {
      "key": "hard-sort-glucose-emergencies-and-insulin-timing",
      "title": "Glucose emergencies and insulin timing",
      "mode": "sort",
      "modeLabel": "Cue Sort",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-sequence-focused-health-assessment": {
      "key": "hard-sequence-focused-health-assessment",
      "title": "Focused health assessment",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-sequence-ecg-intervals-and-cardiac-markers": {
      "key": "hard-sequence-ecg-intervals-and-cardiac-markers",
      "title": "ECG intervals and cardiac markers",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-sequence-tuning-fork-tests-and-eye-medications": {
      "key": "hard-sequence-tuning-fork-tests-and-eye-medications",
      "title": "Tuning fork tests and eye medications",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-sequence-white-cell-differential-and-inflammation": {
      "key": "hard-sequence-white-cell-differential-and-inflammation",
      "title": "White cell differential and inflammation",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-sequence-fetal-surveillance-and-rh-care": {
      "key": "hard-sequence-fetal-surveillance-and-rh-care",
      "title": "Fetal surveillance and Rh care",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-sequence-glucose-emergencies-and-insulin-timing": {
      "key": "hard-sequence-glucose-emergencies-and-insulin-timing",
      "title": "Glucose emergencies and insulin timing",
      "mode": "sequence",
      "modeLabel": "Sequence Builder",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-math-gcs-component-sum": {
      "key": "hard-math-gcs-component-sum",
      "title": "GCS component sum",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-math-ecg-rate-from-small-boxes": {
      "key": "hard-math-ecg-rate-from-small-boxes",
      "title": "ECG rate from small boxes",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-math-ecg-rate-from-six-seconds": {
      "key": "hard-math-ecg-rate-from-six-seconds",
      "title": "ECG rate from six seconds",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-math-full-bpp-score": {
      "key": "hard-math-full-bpp-score",
      "title": "Full BPP score",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-math-earliest-nph-peak": {
      "key": "hard-math-earliest-nph-peak",
      "title": "Earliest NPH peak",
      "mode": "math",
      "modeLabel": "Clinical Math",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-clusters-focused-health-assessment": {
      "key": "hard-clusters-focused-health-assessment",
      "title": "Focused health assessment",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-clusters-ecg-intervals-and-cardiac-markers": {
      "key": "hard-clusters-ecg-intervals-and-cardiac-markers",
      "title": "ECG intervals and cardiac markers",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-clusters-tuning-fork-tests-and-eye-medications": {
      "key": "hard-clusters-tuning-fork-tests-and-eye-medications",
      "title": "Tuning fork tests and eye medications",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-clusters-white-cell-differential-and-inflammation": {
      "key": "hard-clusters-white-cell-differential-and-inflammation",
      "title": "White cell differential and inflammation",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-clusters-fetal-surveillance-and-rh-care": {
      "key": "hard-clusters-fetal-surveillance-and-rh-care",
      "title": "Fetal surveillance and Rh care",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-clusters-glucose-emergencies-and-insulin-timing": {
      "key": "hard-clusters-glucose-emergencies-and-insulin-timing",
      "title": "Glucose emergencies and insulin timing",
      "mode": "clusters",
      "modeLabel": "Clue Clusters",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-detective-new-neurologic-change": {
      "key": "hard-detective-new-neurologic-change",
      "title": "New neurologic change",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-detective-rate-on-an-irregular-tracing": {
      "key": "hard-detective-rate-on-an-irregular-tracing",
      "title": "Rate on an irregular tracing",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-detective-localizing-conductive-hearing-loss": {
      "key": "hard-detective-localizing-conductive-hearing-loss",
      "title": "Localizing conductive hearing loss",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-detective-reading-a-differential": {
      "key": "hard-detective-reading-a-differential",
      "title": "Reading a differential",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-detective-interpreting-a-tracing": {
      "key": "hard-detective-interpreting-a-tracing",
      "title": "Interpreting a tracing",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-detective-midafternoon-glucose-drop": {
      "key": "hard-detective-midafternoon-glucose-drop",
      "title": "Midafternoon glucose drop",
      "mode": "detective",
      "modeLabel": "Chart Detective",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-priority-a-change-halfway-through-the-exam": {
      "key": "hard-priority-a-change-halfway-through-the-exam",
      "title": "A change halfway through the exam",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-priority-an-uneven-rhythm": {
      "key": "hard-priority-an-uneven-rhythm",
      "title": "An uneven rhythm",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-priority-a-tuning-fork-discrepancy": {
      "key": "hard-priority-a-tuning-fork-discrepancy",
      "title": "A tuning fork discrepancy",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-priority-a-change-in-the-differential": {
      "key": "hard-priority-a-change-in-the-differential",
      "title": "A change in the differential",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-priority-reading-the-peaks": {
      "key": "hard-priority-reading-the-peaks",
      "title": "Reading the peaks",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-priority-midafternoon-symptoms": {
      "key": "hard-priority-midafternoon-symptoms",
      "title": "Midafternoon symptoms",
      "mode": "priority",
      "modeLabel": "Priority Pick",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-which-pupil-constricts-during-the-direct-response-when-light-enters-the-left-eye": {
      "key": "hard-recall-which-pupil-constricts-during-the-direct-response-when-light-enters-the-left-eye",
      "title": "Which pupil constricts during the direct response when light enters the left eye?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-when-you-illuminate-the-left-eye-what-response-in-the-right-eye-demonstrates-a-consensual-reflex": {
      "key": "hard-recall-when-you-illuminate-the-left-eye-what-response-in-the-right-eye-demonstrates-a-consensual-reflex",
      "title": "When you illuminate the left eye, what response in the right eye demonstrates a consensual reflex?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-what-pupil-change-should-you-expect-when-the-patient-shifts-focus-from-a-distant-object-to-a-near-one": {
      "key": "hard-recall-what-pupil-change-should-you-expect-when-the-patient-shifts-focus-from-a-distant-object-to-a-near-one",
      "title": "What pupil change should you expect when the patient shifts focus from a distant object to a near one?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-what-is-the-assessment-term-for-a-drooping-upper-eyelid": {
      "key": "hard-recall-what-is-the-assessment-term-for-a-drooping-upper-eyelid",
      "title": "What is the assessment term for a drooping upper eyelid?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-a-patient-completes-full-range-with-the-limb-supported-but-cannot-lift-it-against-gravity-what-strength-grade-fits": {
      "key": "hard-recall-a-patient-completes-full-range-with-the-limb-supported-but-cannot-lift-it-against-gravity-what-strength-grade-fits",
      "title": "A patient completes full range with the limb supported but cannot lift it against gravity. What strength grade fits?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-a-patient-completes-full-range-against-gravity-but-cannot-tolerate-added-resistance-what-strength-grade-fits": {
      "key": "hard-recall-a-patient-completes-full-range-against-gravity-but-cannot-tolerate-added-resistance-what-strength-grade-fits",
      "title": "A patient completes full range against gravity but cannot tolerate added resistance. What strength grade fits?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-how-do-you-document-an-expected-deep-tendon-reflex": {
      "key": "hard-recall-how-do-you-document-an-expected-deep-tendon-reflex",
      "title": "How do you document an expected deep tendon reflex?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-what-does-a-4-deep-tendon-reflex-indicate": {
      "key": "hard-recall-what-does-a-4-deep-tendon-reflex-indicate",
      "title": "What does a 4+ deep tendon reflex indicate?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 0,
      "difficulty": "hard"
    },
    "hard-recall-what-interval-is-measured-from-the-start-of-p-to-the-start-of-qrs-and-what-range-does-the-guide-give": {
      "key": "hard-recall-what-interval-is-measured-from-the-start-of-p-to-the-start-of-qrs-and-what-range-does-the-guide-give",
      "title": "What interval is measured from the start of P to the start of QRS, and what range does the guide give?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-how-do-you-estimate-the-rate-from-the-large-boxes-between-r-waves-in-a-regular-rhythm": {
      "key": "hard-recall-how-do-you-estimate-the-rate-from-the-large-boxes-between-r-waves-in-a-regular-rhythm",
      "title": "How do you estimate the rate from the large boxes between R waves in a regular rhythm?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-how-can-you-estimate-a-rate-when-the-r-r-intervals-vary": {
      "key": "hard-recall-how-can-you-estimate-a-rate-when-the-r-r-intervals-vary",
      "title": "How can you estimate a rate when the R–R intervals vary?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-what-time-does-one-small-horizontal-box-represent-at-the-standard-paper-speed": {
      "key": "hard-recall-what-time-does-one-small-horizontal-box-represent-at-the-standard-paper-speed",
      "title": "What time does one small horizontal box represent at the standard paper speed?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-can-one-elevated-troponin-establish-that-a-patient-had-an-mi-what-context-matters": {
      "key": "hard-recall-can-one-elevated-troponin-establish-that-a-patient-had-an-mi-what-context-matters",
      "title": "Can one elevated troponin establish that a patient had an MI? What context matters?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-which-cardiac-marker-supports-a-heart-failure-assessment-in-a-patient-with-dyspnea-and-edema": {
      "key": "hard-recall-which-cardiac-marker-supports-a-heart-failure-assessment-in-a-patient-with-dyspnea-and-edema",
      "title": "Which cardiac marker supports a heart failure assessment in a patient with dyspnea and edema?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-what-cbc-result-helps-assess-reduced-oxygen-carrying-capacity-despite-an-acceptable-spo2": {
      "key": "hard-recall-what-cbc-result-helps-assess-reduced-oxygen-carrying-capacity-despite-an-acceptable-spo2",
      "title": "What CBC result helps assess reduced oxygen-carrying capacity despite an acceptable SpO₂?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-which-three-electrolytes-does-the-guide-connect-to-rhythm-and-contraction": {
      "key": "hard-recall-which-three-electrolytes-does-the-guide-connect-to-rhythm-and-contraction",
      "title": "Which three electrolytes does the guide connect to rhythm and contraction?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 1,
      "difficulty": "hard"
    },
    "hard-recall-a-patient-has-left-conductive-hearing-loss-where-should-weber-lateralize": {
      "key": "hard-recall-a-patient-has-left-conductive-hearing-loss-where-should-weber-lateralize",
      "title": "A patient has left conductive hearing loss. Where should Weber lateralize?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-with-left-sensorineural-hearing-loss-where-should-weber-lateralize": {
      "key": "hard-recall-with-left-sensorineural-hearing-loss-where-should-weber-lateralize",
      "title": "With left sensorineural hearing loss, where should Weber lateralize?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-which-rinne-relationship-suggests-a-conductive-deficit": {
      "key": "hard-recall-which-rinne-relationship-suggests-a-conductive-deficit",
      "title": "Which Rinne relationship suggests a conductive deficit?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-does-air-conduction-longer-than-bone-conduction-rule-out-sensorineural-loss": {
      "key": "hard-recall-does-air-conduction-longer-than-bone-conduction-rule-out-sensorineural-loss",
      "title": "Does air conduction longer than bone conduction rule out sensorineural loss?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-how-does-timolol-lower-intraocular-pressure": {
      "key": "hard-recall-how-does-timolol-lower-intraocular-pressure",
      "title": "How does timolol lower intraocular pressure?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-which-glaucoma-drop-causes-miosis-and-helps-aqueous-humor-drain": {
      "key": "hard-recall-which-glaucoma-drop-causes-miosis-and-helps-aqueous-humor-drain",
      "title": "Which glaucoma drop causes miosis and helps aqueous humor drain?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-where-should-the-drop-be-placed-during-eye-medication-administration": {
      "key": "hard-recall-where-should-the-drop-be-placed-during-eye-medication-administration",
      "title": "Where should the drop be placed during eye medication administration?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-what-is-the-purpose-of-punctal-occlusion-after-instilling-an-eye-drop": {
      "key": "hard-recall-what-is-the-purpose-of-punctal-occlusion-after-instilling-an-eye-drop",
      "title": "What is the purpose of punctal occlusion after instilling an eye drop?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 2,
      "difficulty": "hard"
    },
    "hard-recall-what-term-describes-a-high-total-wbc-count": {
      "key": "hard-recall-what-term-describes-a-high-total-wbc-count",
      "title": "What term describes a high total WBC count?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-what-term-describes-a-low-total-wbc-count": {
      "key": "hard-recall-what-term-describes-a-low-total-wbc-count",
      "title": "What term describes a low total WBC count?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-what-does-a-low-neutrophil-count-indicate-even-if-total-wbc-is-reported-separately": {
      "key": "hard-recall-what-does-a-low-neutrophil-count-indicate-even-if-total-wbc-is-reported-separately",
      "title": "What does a low neutrophil count indicate even if total WBC is reported separately?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-what-does-a-left-shift-mean-on-a-differential": {
      "key": "hard-recall-what-does-a-left-shift-mean-on-a-differential",
      "title": "What does a left shift mean on a differential?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-which-granulocyte-is-prominent-in-early-phagocytic-defense": {
      "key": "hard-recall-which-granulocyte-is-prominent-in-early-phagocytic-defense",
      "title": "Which granulocyte is prominent in early phagocytic defense?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-which-circulating-white-cell-can-differentiate-into-a-tissue-macrophage": {
      "key": "hard-recall-which-circulating-white-cell-can-differentiate-into-a-tissue-macrophage",
      "title": "Which circulating white cell can differentiate into a tissue macrophage?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-which-granulocyte-is-associated-with-parasitic-responses-and-allergy": {
      "key": "hard-recall-which-granulocyte-is-associated-with-parasitic-responses-and-allergy",
      "title": "Which granulocyte is associated with parasitic responses and allergy?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-which-granulocyte-contributes-to-inflammation-through-histamine-release": {
      "key": "hard-recall-which-granulocyte-contributes-to-inflammation-through-histamine-release",
      "title": "Which granulocyte contributes to inflammation through histamine release?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 3,
      "difficulty": "hard"
    },
    "hard-recall-at-34-weeks-what-acceleration-criteria-does-the-guide-use-for-a-reactive-nst": {
      "key": "hard-recall-at-34-weeks-what-acceleration-criteria-does-the-guide-use-for-a-reactive-nst",
      "title": "At 34 weeks, what acceleration criteria does the guide use for a reactive NST?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-what-follow-up-can-a-nonreactive-nst-prompt": {
      "key": "hard-recall-what-follow-up-can-a-nonreactive-nst-prompt",
      "title": "What follow-up can a nonreactive NST prompt?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-what-are-the-two-components-of-a-modified-bpp": {
      "key": "hard-recall-what-are-the-two-components-of-a-modified-bpp",
      "title": "What are the two components of a modified BPP?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-how-are-the-five-variables-in-a-full-bpp-scored": {
      "key": "hard-recall-how-are-the-five-variables-in-a-full-bpp-scored",
      "title": "How are the five variables in a full BPP scored?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-which-patient-s-rh-and-antibody-findings-fit-the-guide-s-prophylaxis-example": {
      "key": "hard-recall-which-patient-s-rh-and-antibody-findings-fit-the-guide-s-prophylaxis-example",
      "title": "Which patient’s Rh and antibody findings fit the guide’s prophylaxis example?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-which-laboratory-screen-matters-when-checking-for-prior-sensitization": {
      "key": "hard-recall-which-laboratory-screen-matters-when-checking-for-prior-sensitization",
      "title": "Which laboratory screen matters when checking for prior sensitization?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-at-what-gestational-age-does-the-guide-describe-routine-antenatal-rh-prophylaxis": {
      "key": "hard-recall-at-what-gestational-age-does-the-guide-describe-routine-antenatal-rh-prophylaxis",
      "title": "At what gestational age does the guide describe routine antenatal Rh prophylaxis?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-after-delivery-what-infant-result-informs-the-postpartum-rh-prophylaxis-decision": {
      "key": "hard-recall-after-delivery-what-infant-result-informs-the-postpartum-rh-prophylaxis-decision",
      "title": "After delivery, what infant result informs the postpartum Rh prophylaxis decision?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 4,
      "difficulty": "hard"
    },
    "hard-recall-using-the-ndee-guide-example-when-is-nph-given-at-08-00-expected-to-peak": {
      "key": "hard-recall-using-the-ndee-guide-example-when-is-nph-given-at-08-00-expected-to-peak",
      "title": "Using the NDEE guide example, when is NPH given at 08:00 expected to peak?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-what-does-onset-mean-on-the-class-insulin-timing-table": {
      "key": "hard-recall-what-does-onset-mean-on-the-class-insulin-timing-table",
      "title": "What does onset mean on the class insulin timing table?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-which-part-of-the-insulin-profile-best-identifies-the-strongest-effect": {
      "key": "hard-recall-which-part-of-the-insulin-profile-best-identifies-the-strongest-effect",
      "title": "Which part of the insulin profile best identifies the strongest effect?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-which-part-of-the-profile-tells-how-long-the-effect-lasts": {
      "key": "hard-recall-which-part-of-the-profile-tells-how-long-the-effect-lasts",
      "title": "Which part of the profile tells how long the effect lasts?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-what-chain-connects-severe-insulin-deficiency-to-acidosis-in-dka": {
      "key": "hard-recall-what-chain-connects-severe-insulin-deficiency-to-acidosis-in-dka",
      "title": "What chain connects severe insulin deficiency to acidosis in DKA?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-which-pattern-suggests-hhs-more-than-classic-dka": {
      "key": "hard-recall-which-pattern-suggests-hhs-more-than-classic-dka",
      "title": "Which pattern suggests HHS more than classic DKA?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-during-illness-what-additional-monitoring-may-the-diabetes-care-plan-call-for": {
      "key": "hard-recall-during-illness-what-additional-monitoring-may-the-diabetes-care-plan-call-for",
      "title": "During illness, what additional monitoring may the diabetes care plan call for?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    },
    "hard-recall-what-does-ketonuria-mean-and-what-other-information-helps-interpret-it": {
      "key": "hard-recall-what-does-ketonuria-mean-and-what-other-information-helps-interpret-it",
      "title": "What does ketonuria mean, and what other information helps interpret it?",
      "mode": "recall",
      "modeLabel": "Rapid Recall",
      "unitIndex": 5,
      "difficulty": "hard"
    }
  }
};
});
