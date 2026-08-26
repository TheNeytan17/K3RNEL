import bcrypt from "bcryptjs";
import { AppointmentStatus, Mode, Role } from "../generated/prisma/enums";
import { prisma } from "../src/config/prisma";

async function main() {
    console.log("K3RNEL — Starting seed...");

    // ============================================================
    // 1. CLEANUP — reverse FK order
    // ============================================================
    await prisma.appointmentImplant.deleteMany();
    await prisma.appointmentStatusHistory.deleteMany();
    await prisma.review.deleteMany();
    await prisma.appointment.deleteMany();
    await prisma.implant.deleteMany();
    await prisma.implantCategory.deleteMany();
    await prisma.bodyPart.deleteMany();
    await prisma.serviceSpecialty.deleteMany();
    await prisma.professionalSpecialty.deleteMany();
    await prisma.service.deleteMany();
    await prisma.specialty.deleteMany();
    await prisma.category.deleteMany();
    await prisma.professionalProfile.deleteMany();
    await prisma.user.deleteMany();
    console.log("  ✓ Tables cleared");

    // ============================================================
    // 2. USERS
    // Avance 1 requires minimum 8 users.
    // Includes: 1 admin, 3 professionals, 4 clients.
    // Includes 1 inactive user (state: false) for filter testing.
    // ============================================================
    const PASSWORD = await bcrypt.hash("K3rnel#2077", 10);
    
    await prisma.user.createMany({
        data: [
            // Admin
            { name: "Neitan Morales",       email: "neitan@k3rnel.com",    password: PASSWORD, phone: "31898515", role: Role.ADMIN,        state: true  },
            // Professionals
            { name: "Ignacio Santos",       email: "ignacio@k3rnel.com",   password: PASSWORD, phone: "31898518", role: Role.PROFESSIONAL, state: true  },
            { name: "Alfonso Portocarrero", email: "alfonso@k3rnel.com",   password: PASSWORD, phone: "31898519", role: Role.PROFESSIONAL, state: true  },
            { name: "Guillermo Conejo",     email: "guillermo@k3rnel.com", password: PASSWORD, phone: "31898520", role: Role.PROFESSIONAL, state: true  },
            // Clients
            { name: "Johan Hutten",         email: "johan@k3rnel.com",     password: PASSWORD, phone: "31898516", role: Role.USER,         state: true  },
            { name: "Carlos Garrincha",     email: "carlos@k3rnel.com",    password: PASSWORD, phone: "31898517", role: Role.USER,         state: true  },
            { name: "Vera Stalnova",        email: "vera@k3rnel.com",      password: PASSWORD, phone: "31898521", role: Role.USER,         state: true  },
            // Inactive client — for filter/state testing
            { name: "Null Ferreira",        email: "null@k3rnel.com",      password: PASSWORD, phone: "31898522", role: Role.USER,         state: false },
        ],
    });

    // Map 1 — users by email
    const usersRaw = await prisma.user.findMany();
    const userMap = Object.fromEntries(usersRaw.map((u) => [u.email, u.id]));
    console.log("  ✓ Users created (8)");

    // ============================================================
    // 3. PROFESSIONAL PROFILES
    // Avance 1 requires minimum 5 professionals.
    // Includes professionals with isAvailable: false for filter testing.
    // NOTE: yearsOfExperience, isAvailable (updated field names)
    // ============================================================
    await prisma.professionalProfile.create({
        data: {
            user:             { connect: { id: userMap["ignacio@k3rnel.com"] } },
            title:            "Class A Implant Neurosurgeon",
            description:      "12-year veteran of clandestine and formal neural modification. My eyes are Axiom-9 digital retinas that I calibrated myself. Specialized in high-density cortex chips and corrupted hardware extraction.",
            yearsOfExperience: 12,
            mode:             Mode.PRESENTIAL,
            address:          "Alajuela/Alajuela/San Jose Neighborhood",
            hourlyRate:       350.0,
            isAvailable:      true,
            image:            "ignacio-santos.png",
        },
    });
    await prisma.professionalProfile.create({
        data: {
            user:             { connect: { id: userMap["alfonso@k3rnel.com"] } },
            title:            "Cybernetic Prosthetics Designer",
            description:      "My left arm is the Phantom-7 model that I designed myself 4 years ago. Every prosthetic includes 6-axis neural control and 200-point haptic feedback.",
            yearsOfExperience: 8,
            mode:             Mode.HYBRID,
            address:          "Alajuela/Orotina/Labrador",
            hourlyRate:       420.0,
            isAvailable:      true,
            image:            "alfonso-portocarrero.png",
        },
    });
    await prisma.professionalProfile.create({
        data: {
            user:             { connect: { id: userMap["guillermo@k3rnel.com"] } },
            title:            "Medical Biohacking Consultant",
            description:      "Expert in human optimization through controlled genetic modulation. I have had first-generation nanobots in my bloodstream for 3 years.",
            yearsOfExperience: 7,
            mode:             Mode.HYBRID,
            address:          "Alajuela/Alajuela/Atenas",
            hourlyRate:       60.0,
            isAvailable:      true,
            image:            "guillermo-conejo.jpg",
        },
    });
    // Extra professionals to meet the minimum of 5
    // Professional 4 — unavailable (isAvailable: false)
    await prisma.user.create({
        data: {
            name: "Victor Vektor", email: "vic@k3rnel.com", password: PASSWORD,
            phone: "31898523", role: Role.PROFESSIONAL, state: true,
            professionalProfile: {
                create: {
                    title:            "Nanobot Systems Engineer",
                    description:      "Pioneer in second-generation medical nanobot programming. Currently off rotation for equipment maintenance. Specialized in molecular-scale tissue repair and ceramic bone coating.",
                    yearsOfExperience: 9,
                    mode:             Mode.VIRTUAL,
                    address:          "San Jose/San Jose/Escalante",
                    hourlyRate:       310.0,
                    isAvailable:      false,
                    image:            "Viktor Vektor.webp",
                },
            },
        },
    });
    // Professional 5 — virtual only
    await prisma.user.create({
        data: {
            name: "Nina Kraviz", email: "nina@k3rnel.com", password: PASSWORD,
            phone: "31898524", role: Role.PROFESSIONAL, state: true,
            professionalProfile: {
                create: {
                    title:            "Wearable Integration Specialist",
                    description:      "My auditory implant processes 4 languages in real time and filters ambient noise to -60dB. Expert in syncing subdermal devices and external wearables. Security and firmware backdoor auditing.",
                    yearsOfExperience: 9,
                    mode:             Mode.VIRTUAL,
                    address:          "Heredia/Heredia/Digital Sector",
                    hourlyRate:       310.0,
                    isAvailable:      true,
                    image:            "Nina_Kraviz.webp",
                },
            },
        },
    });

    // Map 2 — professional profiles by title
    const profilesRaw = await prisma.professionalProfile.findMany();
    const profileMap = Object.fromEntries(profilesRaw.map((pp) => [pp.title, pp.id]));
    // Refresh userMap after new users were created
    const usersRaw2 = await prisma.user.findMany();
    const userMapFull = Object.fromEntries(usersRaw2.map((u) => [u.email, u.id]));
    console.log("  ✓ Professional profiles created (5)");

    // ============================================================
    // 4. SERVICE CATEGORIES
    // Avance 1 requires minimum 5 categories.
    // Includes 1 inactive category (state: false) for filter testing.
    // ============================================================
    await prisma.category.createMany({
        data: [
            { name: "Neural Augmentation",    description: "Cognitive, sensory, and memory implants",                     state: true  },
            { name: "Bionic Prosthetics",     description: "Smart limbs and organs with integrated AI",                   state: true  },
            { name: "Nanotechnology",         description: "Therapeutic nanobots and molecular cellular coverage",        state: true  },
            { name: "Integrated Wearables",   description: "Subdermal devices and dermal sensors",                        state: true  },
            { name: "Digital Diagnostics",    description: "Biometric scanning and neural firmware auditing",             state: true  },
            // Inactive — for filter/state testing
            { name: "Experimental Protocols", description: "Procedures under research — not available for public booking", state: false },
        ],
    });

    // Map 3 — categories by name
    const categoriesRaw = await prisma.category.findMany();
    const categoryMap = Object.fromEntries(categoriesRaw.map((c) => [c.name, c.id]));
    console.log("  ✓ Categories created (6 — 1 inactive)");

    // ============================================================
    // 5. SPECIALTIES
    // Avance 1 requires minimum 8 specialties.
    // Includes 1 inactive specialty (state: false) for filter testing.
    // ============================================================
    await prisma.specialty.createMany({
        data: [
            { name: "Implant Neurosurgery",              description: "Insertion, calibration, and maintenance of neural implants.",                                                       state: true  },
            { name: "Smart Prosthetic Design",           description: "Development of artificial limbs with AI and adaptive sensory response.",                                            state: true  },
            { name: "Dermal-Wearable Integration",       description: "Implementation of subdermal devices and wearables connected to the skin.",                                         state: true  },
            { name: "Biological Firmware",               description: "Programming interfaces between software and biological systems to optimize organic functions.",                     state: true  },
            { name: "Offensive Biohacking",              description: "Advanced organism modification to improve physical and cognitive capabilities in hostile environments.",            state: true  },
            { name: "Post-Augmentation Rehabilitation",  description: "Processes to adapt the body to recent implants and restore neurological stability.",                               state: true  },
            { name: "Nanobot Engineering",               description: "Programming, injection, and monitoring of medical nanobot swarms.",                                                state: true  },
            { name: "Combat Augmentation Systems",       description: "Installation and tuning of implants designed for extreme physical performance in high-threat scenarios.",           state: true  },
            // Inactive — for filter/state testing
            { name: "Experimental Neural Mapping",       description: "Unregistered procedure under development — not available.",                                                        state: false },
        ],
    });

    // Map 4 — specialties by name
    const specialtiesRaw = await prisma.specialty.findMany();
    const specialtyMap = Object.fromEntries(specialtiesRaw.map((s) => [s.name, s.id]));
    console.log("  ✓ Specialties created (9 — 1 inactive)");

    // ============================================================
    // 6. SERVICES
    // Avance 1 requires minimum 10 services.
    // Includes 1 inactive service (state: false) for filter testing.
    // NOTE: idProfessional (updated field name via relation)
    // ============================================================

    // Ignacio Santos — Class A Implant Neurosurgeon
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },     category: { connect: { id: categoryMap["Neural Augmentation"]  } }, name: "Implant Installation",           description: "Surgical procedure to install any implant from the K3RNEL catalog. Includes pre-scan mapping, AI-guided surgery, initial calibration, and a 48-hour recovery protocol.", basePrice: 3500.0, estimatedDuration: 3.0, mode: Mode.PRESENTIAL, state: true, allowsImplants: true } });
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },     category: { connect: { id: categoryMap["Neural Augmentation"]  } }, name: "Implant Extraction",             description: "Surgical removal of any active, corrupted, or incompatible implant. Includes hardware forensic analysis and a compatibility report for reinstallation.",                      basePrice: 900.0,  estimatedDuration: 2.0, mode: Mode.PRESENTIAL, state: true  } });
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },     category: { connect: { id: categoryMap["Digital Diagnostics"] } }, name: "Implant Calibration",            description: "Fine-tuning of any installed implant: sensory thresholds, latency, signal filters, and firmware updates. Compatible with the full catalog.",                              basePrice: 750.0,  estimatedDuration: 1.0, mode: Mode.PRESENTIAL, state: true  } });
    // Alfonso Portocarrero — Cybernetic Prosthetics Designer
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },  category: { connect: { id: categoryMap["Bionic Prosthetics"]  } }, name: "Implant Installation",           description: "Neural installation and bonding of any implant, specialized in limb prosthetics. Includes a 72-hour neural bonding process and haptic feedback calibration.",              basePrice: 5000.0, estimatedDuration: 4.0, mode: Mode.PRESENTIAL, state: true, allowsImplants: true } });
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },  category: { connect: { id: categoryMap["Digital Diagnostics"] } }, name: "Firmware Audit",                 description: "Deep analysis of any active implant firmware. Detects backdoors, data leaks, and vulnerabilities. Delivers a technical report and an optional security patch.",            basePrice: 1200.0, estimatedDuration: 1.5, mode: Mode.HYBRID,      state: true  } });
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },  category: { connect: { id: categoryMap["Bionic Prosthetics"]  } }, name: "Post-Augmentation Rehabilitation", description: "Neurological and physical recovery protocol after any implant installation. Includes progressive calibration and rejection monitoring.",                              basePrice: 600.0,  estimatedDuration: 1.5, mode: Mode.HYBRID,      state: true  } });
    // Guillermo Conejo — Medical Biohacking Consultant
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Medical Biohacking Consultant"] } },    category: { connect: { id: categoryMap["Integrated Wearables"]}}, name: "Implant Installation",           description: "Outpatient installation of any implant specialized in subdermal devices and wearables. Performed under local anesthesia or light sedation.",                              basePrice: 400.0,  estimatedDuration: 1.0, mode: Mode.PRESENTIAL, state: true, allowsImplants: true } });
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Medical Biohacking Consultant"] } },    category: { connect: { id: categoryMap["Nanotechnology"]      } }, name: "Nanobot Therapy",                description: "Administration of a nanobot swarm for tissue repair, sealing leaking implants, and bone regeneration. Swarm activated by RF signal and neutralized after 72 hours.",      basePrice: 2100.0, estimatedDuration: 2.0, mode: Mode.PRESENTIAL, state: true  } });
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Medical Biohacking Consultant"] } },    category: { connect: { id: categoryMap["Digital Diagnostics"] } }, name: "Biohacking Consultation",        description: "Assessment and augmentation planning session. Compatibility analysis between implants and a personalized improvement roadmap. Virtual or in-person.",                     basePrice: 250.0,  estimatedDuration: 1.0, mode: Mode.HYBRID,      state: true  } });
    // Cipher Osei — Wearable Integration Specialist (extra service, inactive for testing)
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Wearable Integration Specialist"] } },  category: { connect: { id: categoryMap["Integrated Wearables"]}}, name: "Subdermal Sync Session",         description: "Remote configuration of any subdermal device or wearable. Includes latency calibration, encrypted channel setup, and a security profile export.",                         basePrice: 700.0,  estimatedDuration: 1.0, mode: Mode.VIRTUAL,     state: true  } });
    // Inactive service — for filter/state testing
    await prisma.service.create({ data: { professionalProfile: { connect: { id: profileMap["Nanobot Systems Engineer"] } },         category: { connect: { id: categoryMap["Nanotechnology"]      } }, name: "Nanoceramic Bone Coating",       description: "Nano-ceramic material coating for bone structure. Increases impact resistance by 340%. Currently suspended — equipment under maintenance.",                              basePrice: 3300.0, estimatedDuration: 6.0, mode: Mode.PRESENTIAL, state: false } });

    // Map 5 — services by composite key "name|profile title"
    const servicesRaw = await prisma.service.findMany();
    const serviceMap = Object.fromEntries(
        servicesRaw.map((s) => {
            const profile = profilesRaw.find((pp) => pp.id === s.idProfessional);
            return [`${s.name}|${profile?.title}`, s.id];
        })
    );
    console.log("  ✓ Services created (11 — 1 inactive)");

    // ============================================================
    // 7. SPECIALTIES ↔ SERVICES
    // NOTE: serviceId, specialtyId (updated field names)
    //       service, specialty (updated relation names)
    // ============================================================
    const svcSpecialties: { serviceId: number; specialtyId: number }[] = [
        { serviceId: serviceMap["Implant Installation|Class A Implant Neurosurgeon"],            specialtyId: specialtyMap["Implant Neurosurgery"]             },
        { serviceId: serviceMap["Implant Installation|Class A Implant Neurosurgeon"],            specialtyId: specialtyMap["Offensive Biohacking"]             },
        { serviceId: serviceMap["Implant Extraction|Class A Implant Neurosurgeon"],              specialtyId: specialtyMap["Implant Neurosurgery"]             },
        { serviceId: serviceMap["Implant Extraction|Class A Implant Neurosurgeon"],              specialtyId: specialtyMap["Post-Augmentation Rehabilitation"] },
        { serviceId: serviceMap["Implant Calibration|Class A Implant Neurosurgeon"],             specialtyId: specialtyMap["Biological Firmware"]              },
        { serviceId: serviceMap["Implant Calibration|Class A Implant Neurosurgeon"],             specialtyId: specialtyMap["Implant Neurosurgery"]             },
        { serviceId: serviceMap["Implant Installation|Cybernetic Prosthetics Designer"],         specialtyId: specialtyMap["Smart Prosthetic Design"]          },
        { serviceId: serviceMap["Implant Installation|Cybernetic Prosthetics Designer"],         specialtyId: specialtyMap["Post-Augmentation Rehabilitation"] },
        { serviceId: serviceMap["Firmware Audit|Cybernetic Prosthetics Designer"],               specialtyId: specialtyMap["Biological Firmware"]              },
        { serviceId: serviceMap["Firmware Audit|Cybernetic Prosthetics Designer"],               specialtyId: specialtyMap["Dermal-Wearable Integration"]      },
        { serviceId: serviceMap["Post-Augmentation Rehabilitation|Cybernetic Prosthetics Designer"], specialtyId: specialtyMap["Post-Augmentation Rehabilitation"] },
        { serviceId: serviceMap["Post-Augmentation Rehabilitation|Cybernetic Prosthetics Designer"], specialtyId: specialtyMap["Smart Prosthetic Design"]          },
        { serviceId: serviceMap["Implant Installation|Medical Biohacking Consultant"],           specialtyId: specialtyMap["Dermal-Wearable Integration"]      },
        { serviceId: serviceMap["Implant Installation|Medical Biohacking Consultant"],           specialtyId: specialtyMap["Offensive Biohacking"]             },
        { serviceId: serviceMap["Nanobot Therapy|Medical Biohacking Consultant"],                specialtyId: specialtyMap["Nanobot Engineering"]              },
        { serviceId: serviceMap["Nanobot Therapy|Medical Biohacking Consultant"],                specialtyId: specialtyMap["Offensive Biohacking"]             },
        { serviceId: serviceMap["Biohacking Consultation|Medical Biohacking Consultant"],        specialtyId: specialtyMap["Offensive Biohacking"]             },
        { serviceId: serviceMap["Biohacking Consultation|Medical Biohacking Consultant"],        specialtyId: specialtyMap["Biological Firmware"]              },
        { serviceId: serviceMap["Subdermal Sync Session|Wearable Integration Specialist"],       specialtyId: specialtyMap["Dermal-Wearable Integration"]      },
        { serviceId: serviceMap["Subdermal Sync Session|Wearable Integration Specialist"],       specialtyId: specialtyMap["Biological Firmware"]              },
    ];
    for (const rel of svcSpecialties) {
        await prisma.serviceSpecialty.create({
            data: {
                service:   { connect: { id: rel.serviceId   } },
                specialty: { connect: { id: rel.specialtyId } },
            },
        });
    }

    // ============================================================
    // 8. SPECIALTIES ↔ PROFESSIONALS
    // NOTE: professionalId, specialtyId (updated field names)
    //       professional, specialty (updated relation names)
    // ============================================================
    const profSpecialties: { professionalId: number; specialtyId: number }[] = [
        { professionalId: profileMap["Class A Implant Neurosurgeon"],    specialtyId: specialtyMap["Implant Neurosurgery"]             },
        { professionalId: profileMap["Class A Implant Neurosurgeon"],    specialtyId: specialtyMap["Biological Firmware"]              },
        { professionalId: profileMap["Class A Implant Neurosurgeon"],    specialtyId: specialtyMap["Post-Augmentation Rehabilitation"] },
        { professionalId: profileMap["Cybernetic Prosthetics Designer"], specialtyId: specialtyMap["Smart Prosthetic Design"]          },
        { professionalId: profileMap["Cybernetic Prosthetics Designer"], specialtyId: specialtyMap["Biological Firmware"]              },
        { professionalId: profileMap["Cybernetic Prosthetics Designer"], specialtyId: specialtyMap["Offensive Biohacking"]            },
        { professionalId: profileMap["Medical Biohacking Consultant"],   specialtyId: specialtyMap["Dermal-Wearable Integration"]      },
        { professionalId: profileMap["Medical Biohacking Consultant"],   specialtyId: specialtyMap["Offensive Biohacking"]            },
        { professionalId: profileMap["Medical Biohacking Consultant"],   specialtyId: specialtyMap["Post-Augmentation Rehabilitation"] },
        { professionalId: profileMap["Nanobot Systems Engineer"],        specialtyId: specialtyMap["Nanobot Engineering"]              },
        { professionalId: profileMap["Wearable Integration Specialist"], specialtyId: specialtyMap["Dermal-Wearable Integration"]      },
        { professionalId: profileMap["Wearable Integration Specialist"], specialtyId: specialtyMap["Biological Firmware"]              },
    ];
    for (const rel of profSpecialties) {
        await prisma.professionalSpecialty.create({
            data: {
                professional: { connect: { id: rel.professionalId } },
                specialty:    { connect: { id: rel.specialtyId    } },
            },
        });
    }
    console.log("  ✓ Specialty relations created");

    // ============================================================
    // 9. BODY PARTS
    // ============================================================
    await prisma.bodyPart.createMany({
        data: [
            { name: "Frontal Cortex"   },
            { name: "Ocular System"    },
            { name: "Operating System" },
            { name: "Hands"            },
            { name: "Arms"             },
            { name: "Legs"             },
            { name: "Skeleton"         },
        ],
    });
    const bodyPartsRaw = await prisma.bodyPart.findMany();
    const bodyPartMap = Object.fromEntries(bodyPartsRaw.map((bp) => [bp.name, bp.id]));

    // ============================================================
    // 10. IMPLANT CATEGORIES
    // NOTE: model is now ImplantCategory (was CategoryImplant)
    // ============================================================
    await prisma.implantCategory.createMany({
        data: [
            { name: "Cognitive Enhancement",    state: true },
            { name: "Optical System",           state: true },
            { name: "Combat Enhancement",       state: true },
            { name: "Augmented Mobility",       state: true },
            { name: "Structural Reinforcement", state: true },
        ],
    });
    const catImplantsRaw = await prisma.implantCategory.findMany();
    const catImplantMap = Object.fromEntries(catImplantsRaw.map((ci) => [ci.name, ci.id]));
    console.log("  ✓ Body parts and implant categories created");

    // ============================================================
    // 11. IMPLANTS
    // NOTE: image (was imagen), categoryId, bodyPartId (updated field names)
    // ============================================================
    const implantData = [
        // Frontal Cortex / Cognitive Enhancement
        { name: "Camillo RAM Manager",         description: "Neural RAM manager that redistributes cognitive resources in real time to optimize simultaneous multi-task processing.",                                             image: "camillo-ram-manager.png",       basePrice: 1200.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Ex-Disk",                     description: "Neural external storage disk that expands short-term memory capacity. Compatible with third-generation RAM-Bio modules.",                                          image: "ex-disk.webp",                  basePrice: 950.0,  cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Heal-On-Kill",                description: "Adrenergic feedback chip that releases repair nanobots into the bloodstream when a threat is neutralized.",                                                        image: "heal-on-kill.webp",             basePrice: 1800.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Limbic System Enhancement",   description: "Limbic system upgrade for precise emotional control and selective suppression of stress responses in high-risk situations.",                                       image: "limbic-system-enhancement.webp", basePrice: 2200.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Mechatronic Core",            description: "Subcortical mechatronic core that synchronizes implants from different manufacturers through a unified neural communication protocol.",                             image: "mechatronic-core.webp",         basePrice: 3100.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Memory Boost",                description: "Episodic memory amplifier. Increases clarity and speed of memory retrieval by 340%.",                                                                             image: "memory-boost.png",             basePrice: 780.0,  cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "RAM Upgrade",                 description: "Second-generation neural RAM expansion. Increases parallel processing capacity without modifying the existing synaptic architecture.",                             image: "ram-upgrade.png",              basePrice: 1400.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Self-Ice",                    description: "Neural self-defense system that temporarily freezes implant connections under hack attack. Activates autonomous counter-firewalls.",                               image: "self-ice.webp",                 basePrice: 2600.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        { name: "Visual Cortex Support",       description: "Visual cortex support that improves optical implant information processing and reduces visual response latency.",                                                  image: "visual-cortex-support.png",    basePrice: 1650.0, cat: "Cognitive Enhancement",    bp: "Frontal Cortex"   },
        // Ocular System / Optical System
        { name: "Ocular System Mk1",           description: "First-generation digital retina. Basic night vision, 4x optical zoom, and short-range thermal signature detection.",                                               image: "kiroshi-optics.webp",          basePrice: 1100.0, cat: "Optical System",           bp: "Ocular System"    },
        { name: "Ocular System Mk2",           description: "Second-generation digital retina. Adds electromagnetic vision, 8K recording, and biometric identification HUD.",                                                   image: "kiroshi-optics.webp",          basePrice: 2400.0, cat: "Optical System",           bp: "Ocular System"    },
        { name: "Ocular System Mk3",           description: "Third-generation digital retina. Quantum vision, materials analysis, threat detection at 800 m, and AES-512 encrypted visual feed.",                              image: "kiroshi-optics.webp",          basePrice: 4800.0, cat: "Optical System",           bp: "Ocular System"    },
        // Operating System / Cognitive Enhancement
        { name: "QianT Sandevistan — Warp Dancer", description: "Temporal slowdown operating system. Stretches time perception up to 5x for 8 seconds. The most coveted implant in the black market.",                       image: "qiant-sandevistan-warp-dancer.webp", basePrice: 8500.0, cat: "Cognitive Enhancement",    bp: "Operating System" },
        { name: "Militech Berserk Mk5",        description: "Military-grade berserk combat system. Increases strength, reaction speed, and damage resistance by 200% for 12 seconds.",                                         image: "MilitechBerserkMk5.webp",      basePrice: 7200.0, cat: "Cognitive Enhancement",    bp: "Operating System" },
        { name: "Biodyne Berserk",             description: "Civilian version of the berserk system. Controlled pain suppression and adrenaline boost. No corporate licensing restrictions.",                                   image: "biodyne-berserk.webp",         basePrice: 3900.0, cat: "Cognitive Enhancement",    bp: "Operating System" },
        // Hands / Combat Enhancement
        { name: "Ballistic Coprocessor",       description: "Ballistic coprocessor that calculates projectile trajectories in real time and adjusts hand position to maximize shooting accuracy.",                              image: "ballistic-coprocessor.webp",   basePrice: 2800.0, cat: "Combat Enhancement",       bp: "Hands"            },
        { name: "Smart Link",                  description: "Direct neural link with smart weapons. Synchronizes the weapon sight with the user's retina. Compatible with smart models from 9mm and up.",                      image: "smart-link.webp",              basePrice: 1900.0, cat: "Combat Enhancement",       bp: "Hands"            },
        // Arms / Combat Enhancement
        { name: "Gorilla Arms",                description: "Titanium and carbon-fiber arms with industrial servomotors. 800 kg crushing force. Compatible with Smart Link.",                                                   image: "gorilla-arms-1.webp",          basePrice: 5500.0, cat: "Combat Enhancement",       bp: "Arms"             },
        { name: "Mantis Blades",               description: "Retractable tungsten blades integrated into the forearm. Deploy in 40ms. Replaceable monowire edge.",                                                             image: "mantis-blades-1.webp",         basePrice: 4700.0, cat: "Combat Enhancement",       bp: "Arms"             },
        { name: "Monowire",                    description: "Retractable monomolecular cable from the wrist. Can cut light armor. Length control up to 3m through a neural interface.",                                        image: "monowire-1.webp",              basePrice: 3600.0, cat: "Combat Enhancement",       bp: "Arms"             },
        // Legs / Augmented Mobility
        { name: "Fortified Ankles",            description: "Ankles reinforced with alloy shock absorbers. Allow falls from 20m without structural damage and increase sprint speed by 25%.",                                   image: "fortified-ankles.webp",        basePrice: 2100.0, cat: "Augmented Mobility",       bp: "Legs"             },
        { name: "Lynx Paws",                   description: "Absorbent polymer foot pads that eliminate footsteps on hard surfaces. Essential for infiltration operations.",                                                    image: "lynx-paws.webp",               basePrice: 1750.0, cat: "Augmented Mobility",       bp: "Legs"             },
        { name: "Reinforced Tendons",          description: "Synthetic Kevlar tendons that double vertical jump capability and reduce post-exertion muscle recovery time.",                                                     image: "reinforced-tendons.webp",      basePrice: 2900.0, cat: "Augmented Mobility",       bp: "Legs"             },
        // Skeleton / Structural Reinforcement
        { name: "Bionic Lungs",                description: "Bionic lungs that filter contaminants and allow extended breath-holding up to 12 minutes. Includes an environmental toxin sensor.",                               image: "bionic-lungs.webp",            basePrice: 6200.0, cat: "Structural Reinforcement",  bp: "Skeleton"         },
        { name: "Bionic Joints",               description: "Titanium-carbon joints with an expanded range of motion. Eliminate arthritis and natural wear. 10-year warranty.",                                                image: "bionic-joints.webp",           basePrice: 3800.0, cat: "Structural Reinforcement",  bp: "Skeleton"         },
        { name: "Titanium Bones",              description: "Microporous titanium-coated skeleton. Increases bone strength by 500% and reduces the X-ray signature to evade basic scanners.",                                  image: "titanium-bones.webp",          basePrice: 9800.0, cat: "Structural Reinforcement",  bp: "Skeleton"         },
    ];

    for (const imp of implantData) {
        await prisma.implant.create({
            data: {
                name:        imp.name,
                description: imp.description,
                image:       imp.image,
                state:       true,
                basePrice:   imp.basePrice,
                category:    { connect: { id: catImplantMap[imp.cat] } },
                bodyPart:    { connect: { id: bodyPartMap[imp.bp]    } },
            },
        });
    }

    // Map 6 — implants by name
    const implantsRaw = await prisma.implant.findMany();
    const implantMap = Object.fromEntries(implantsRaw.map((i) => [i.name, i.id]));
    console.log("  ✓ Implants created (26)");

    // ============================================================
    // 12. APPOINTMENTS
    // Avance 1 requires minimum 12 appointments.
    // Must include: all statuses, virtual and presential modes,
    // different dates and hours, different clients/professionals/services.
    // NOTE: professional relation (updated), professionalComment (updated)
    // ============================================================

    // Apt 1 — Johan | Implant Installation | Ignacio | PENDING | PRESENTIAL
    const apt1 = await prisma.appointment.create({
        data: {
            user:            { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            service:         { connect: { id: serviceMap["Implant Installation|Class A Implant Neurosurgeon"] } },
            professional:    { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },
            appointmentDate: new Date("2026-07-15"),
            startTime: 9.0, endTime: 12.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.PENDING,
            userComment: "I want to install the Camillo RAM Manager and the Ex-Disk. I have an MK2 cortex chip. Is it compatible?",
            totalPrice: 3500.0 + 1200.0 + 950.0,
            appointmentImplants: { create: [
                { quantity: 1, unitPrice: 1200.0, implant: { connect: { id: implantMap["Camillo RAM Manager"] } } },
                { quantity: 1, unitPrice: 950.0,  implant: { connect: { id: implantMap["Ex-Disk"]            } } },
            ]},
        },
    });

    // Apt 2 — Carlos | Implant Installation | Alfonso | PENDING | PRESENTIAL
    const apt2 = await prisma.appointment.create({
        data: {
            user:            { connect: { id: userMapFull["carlos@k3rnel.com"]   } },
            service:         { connect: { id: serviceMap["Implant Installation|Cybernetic Prosthetics Designer"] } },
            professional:    { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },
            appointmentDate: new Date("2026-07-18"),
            startTime: 10.0, endTime: 14.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.PENDING,
            userComment: "Lost my right arm 3 months ago. Stump is fully healed. Want Gorilla Arms with brushed titanium casing.",
            totalPrice: 5000.0 + 5500.0,
            appointmentImplants: { create: [
                { quantity: 1, unitPrice: 5500.0, implant: { connect: { id: implantMap["Gorilla Arms"] } } },
            ]},
        },
    });

    // Apt 3 — Johan | Implant Installation | Guillermo | ACCEPTED | PRESENTIAL
    const apt3 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            service:             { connect: { id: serviceMap["Implant Installation|Medical Biohacking Consultant"] } },
            professional:        { connect: { id: profileMap["Medical Biohacking Consultant"] } },
            appointmentDate:     new Date("2026-07-10"),
            startTime: 14.0, endTime: 15.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.ACCEPTED,
            userComment:         "Replacing my previous NFC chip — stopped responding. Need sector access compatibility.",
            professionalComment: "Confirmed. Bring the log from your previous chip. Components compatible with sectors 7-12.",
            totalPrice: 400.0,
        },
    });

    // Apt 4 — Johan | Nanobot Therapy | Guillermo | COMPLETED | PRESENTIAL
    const apt4 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            service:             { connect: { id: serviceMap["Nanobot Therapy|Medical Biohacking Consultant"] } },
            professional:        { connect: { id: profileMap["Medical Biohacking Consultant"] } },
            appointmentDate:     new Date("2026-06-20"),
            startTime: 8.0, endTime: 10.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.COMPLETED,
            userComment:         "Microfractures in left ribs from a fall. Dorsal implant seal is also leaking.",
            professionalComment: "Procedure completed. Swarm activated in rib area and dorsal seal at 100%. Return in 72 hours.",
            totalPrice: 2100.0,
        },
    });

    // Apt 5 — Carlos | Firmware Audit | Alfonso | COMPLETED | HYBRID/VIRTUAL
    const apt5 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["carlos@k3rnel.com"]   } },
            service:             { connect: { id: serviceMap["Firmware Audit|Cybernetic Prosthetics Designer"] } },
            professional:        { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },
            appointmentDate:     new Date("2026-06-25"),
            startTime: 15.0, endTime: 17.0,
            mode: Mode.VIRTUAL, status: AppointmentStatus.COMPLETED,
            userComment:         "My hearing implant is sending telemetry to an unrecognized IP. Suspect corporate backdoor.",
            professionalComment: "Backdoor confirmed: Axiom Corp v3.2 active without consent. Patch applied. Telemetry blocked.",
            totalPrice: 1200.0,
        },
    });

    // Apt 6 — Carlos | Implant Extraction | Ignacio | REJECTED | PRESENTIAL
    const apt6 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["carlos@k3rnel.com"]   } },
            service:             { connect: { id: serviceMap["Implant Extraction|Class A Implant Neurosurgeon"] } },
            professional:        { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },
            appointmentDate:     new Date("2026-07-05"),
            startTime: 11.0, endTime: 13.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.REJECTED,
            userComment:         "Generic ocular implant with incorrect readings and headaches. Want it removed and replaced with Ocular System Mk1.",
            professionalComment: "Cannot proceed: vascular adhesions detected. Refer to Alfonso or wait 3 weeks.",
            totalPrice: 900.0 + 1100.0,
            appointmentImplants: { create: [
                { quantity: 1, unitPrice: 1100.0, implant: { connect: { id: implantMap["Ocular System Mk1"] } } },
            ]},
        },
    });

    // Apt 7 — Johan | Implant Calibration | Ignacio | CANCELLED | PRESENTIAL
    const apt7 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            service:             { connect: { id: serviceMap["Implant Calibration|Class A Implant Neurosurgeon"] } },
            professional:        { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },
            appointmentDate:     new Date("2026-07-08"),
            startTime: 10.0, endTime: 11.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.CANCELLED,
            userComment:         "Calibrate my Axiom-9 digital retina — intermittent flickering in the night vision channel.",
            professionalComment: "Cancelled by the client before acceptance.",
            totalPrice: 750.0,
        },
    });

    // Apt 8 — Vera | Biohacking Consultation | Guillermo | PENDING | VIRTUAL
    const apt8 = await prisma.appointment.create({
        data: {
            user:            { connect: { id: userMapFull["vera@k3rnel.com"]     } },
            service:         { connect: { id: serviceMap["Biohacking Consultation|Medical Biohacking Consultant"] } },
            professional:    { connect: { id: profileMap["Medical Biohacking Consultant"] } },
            appointmentDate: new Date("2026-07-20"),
            startTime: 11.0, endTime: 12.0,
            mode: Mode.VIRTUAL, status: AppointmentStatus.PENDING,
            userComment: "First time looking into augmentations. Want to understand what implants are compatible with each other before I commit.",
            totalPrice: 250.0,
        },
    });

    // Apt 9 — Vera | Post-Augmentation Rehabilitation | Alfonso | PENDING | VIRTUAL
    const apt9 = await prisma.appointment.create({
        data: {
            user:            { connect: { id: userMapFull["vera@k3rnel.com"]     } },
            service:         { connect: { id: serviceMap["Post-Augmentation Rehabilitation|Cybernetic Prosthetics Designer"] } },
            professional:    { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },
            appointmentDate: new Date("2026-07-25"),
            startTime: 9.0, endTime: 10.5,
            mode: Mode.VIRTUAL, status: AppointmentStatus.PENDING,
            userComment: "Had Reinforced Tendons installed 2 weeks ago. Still feeling neural friction when sprinting. Need a calibration session.",
            totalPrice: 600.0,
        },
    });

    // Apt 10 — Carlos | Implant Calibration | Ignacio | ACCEPTED | PRESENTIAL
    const apt10 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["carlos@k3rnel.com"]   } },
            service:             { connect: { id: serviceMap["Implant Calibration|Class A Implant Neurosurgeon"] } },
            professional:        { connect: { id: profileMap["Class A Implant Neurosurgeon"] } },
            appointmentDate:     new Date("2026-07-22"),
            startTime: 13.0, endTime: 14.0,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.ACCEPTED,
            userComment:         "My Ocular System Mk2 has lag spikes when switching between thermal and normal modes.",
            professionalComment: "Confirmed. Bringing the Mk2 calibration kit. Expect a 45-minute adjustment session.",
            totalPrice: 750.0,
        },
    });

    // Apt 11 — Vera | Firmware Audit | Cipher | PENDING | VIRTUAL
    const apt11 = await prisma.appointment.create({
        data: {
            user:            { connect: { id: userMapFull["vera@k3rnel.com"]     } },
            service:         { connect: { id: serviceMap["Subdermal Sync Session|Wearable Integration Specialist"] } },
            professional:    { connect: { id: profileMap["Wearable Integration Specialist"] } },
            appointmentDate: new Date("2026-07-28"),
            startTime: 16.0, endTime: 17.0,
            mode: Mode.VIRTUAL, status: AppointmentStatus.PENDING,
            userComment: "Just got a subdermal NFC chip and it is not syncing correctly with my external wearable monitor.",
            totalPrice: 700.0,
        },
    });

    // Apt 12 — Johan | Post-Augmentation Rehabilitation | Alfonso | COMPLETED | PRESENTIAL
    const apt12 = await prisma.appointment.create({
        data: {
            user:                { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            service:             { connect: { id: serviceMap["Post-Augmentation Rehabilitation|Cybernetic Prosthetics Designer"] } },
            professional:        { connect: { id: profileMap["Cybernetic Prosthetics Designer"] } },
            appointmentDate:     new Date("2026-06-10"),
            startTime: 9.0, endTime: 10.5,
            mode: Mode.PRESENTIAL, status: AppointmentStatus.COMPLETED,
            userComment:         "Following up after the Camillo RAM Manager install. Occasional memory loop glitches when under cognitive load.",
            professionalComment: "Neural adaptation is progressing normally. Applied stability patch and extended the recovery cooldown by 12 hours.",
            totalPrice: 600.0,
        },
    });
    console.log("  ✓ Appointments created (12 — all statuses, virtual and presential)");

    // ============================================================
    // 13. STATUS HISTORY
    // NOTE: appointment, user (correct relation names — unchanged)
    // ============================================================
    const daysAgo = (n: number) => {
        const d = new Date();
        d.setDate(d.getDate() - n);
        return d;
    };

    const historyData = [
        // Apt 1 — PENDING
        { apt: apt1.id,  email: "johan@k3rnel.com",     old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 2  },
        // Apt 2 — PENDING
        { apt: apt2.id,  email: "carlos@k3rnel.com",    old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 3  },
        // Apt 3 — PENDING → ACCEPTED
        { apt: apt3.id,  email: "johan@k3rnel.com",     old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 10 },
        { apt: apt3.id,  email: "guillermo@k3rnel.com", old: AppointmentStatus.PENDING,  cur: AppointmentStatus.ACCEPTED,  comment: "Operator confirmed availability and equipment.",                     days: 9  },
        // Apt 4 — PENDING → ACCEPTED → COMPLETED
        { apt: apt4.id,  email: "johan@k3rnel.com",     old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 30 },
        { apt: apt4.id,  email: "guillermo@k3rnel.com", old: AppointmentStatus.PENDING,  cur: AppointmentStatus.ACCEPTED,  comment: "Guillermo confirmed swarm and materials availability.",              days: 29 },
        { apt: apt4.id,  email: "guillermo@k3rnel.com", old: AppointmentStatus.ACCEPTED, cur: AppointmentStatus.COMPLETED, comment: "Procedure completed successfully.",                                  days: 28 },
        // Apt 5 — PENDING → ACCEPTED → COMPLETED
        { apt: apt5.id,  email: "carlos@k3rnel.com",    old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 22 },
        { apt: apt5.id,  email: "alfonso@k3rnel.com",   old: AppointmentStatus.PENDING,  cur: AppointmentStatus.ACCEPTED,  comment: "Alfonso confirmed the hybrid session. Audit tools ready.",          days: 21 },
        { apt: apt5.id,  email: "alfonso@k3rnel.com",   old: AppointmentStatus.ACCEPTED, cur: AppointmentStatus.COMPLETED, comment: "Audit completed. Backdoor removed. Patch delivered.",               days: 20 },
        // Apt 6 — PENDING → REJECTED
        { apt: apt6.id,  email: "carlos@k3rnel.com",    old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 15 },
        { apt: apt6.id,  email: "ignacio@k3rnel.com",   old: AppointmentStatus.PENDING,  cur: AppointmentStatus.REJECTED,  comment: "Rejected due to vascular adhesions. See professional comment.",     days: 14 },
        // Apt 7 — PENDING → CANCELLED
        { apt: apt7.id,  email: "johan@k3rnel.com",     old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 18 },
        { apt: apt7.id,  email: "johan@k3rnel.com",     old: AppointmentStatus.PENDING,  cur: AppointmentStatus.CANCELLED, comment: "Client cancelled before acceptance.",                               days: 17 },
        // Apt 8 — PENDING
        { apt: apt8.id,  email: "vera@k3rnel.com",      old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 1  },
        // Apt 9 — PENDING
        { apt: apt9.id,  email: "vera@k3rnel.com",      old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 1  },
        // Apt 10 — PENDING → ACCEPTED
        { apt: apt10.id, email: "carlos@k3rnel.com",    old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 5  },
        { apt: apt10.id, email: "ignacio@k3rnel.com",   old: AppointmentStatus.PENDING,  cur: AppointmentStatus.ACCEPTED,  comment: "Ignacio confirmed the session.",                                    days: 4  },
        // Apt 11 — PENDING
        { apt: apt11.id, email: "vera@k3rnel.com",      old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 1  },
        // Apt 12 — PENDING → ACCEPTED → COMPLETED
        { apt: apt12.id, email: "johan@k3rnel.com",     old: null,                       cur: AppointmentStatus.PENDING,   comment: "Request registered.",                                               days: 40 },
        { apt: apt12.id, email: "alfonso@k3rnel.com",   old: AppointmentStatus.PENDING,  cur: AppointmentStatus.ACCEPTED,  comment: "Alfonso confirmed the in-person rehabilitation session.",           days: 39 },
        { apt: apt12.id, email: "alfonso@k3rnel.com",   old: AppointmentStatus.ACCEPTED, cur: AppointmentStatus.COMPLETED, comment: "Rehabilitation session completed. Stability patch applied.",        days: 38 },
    ];

    for (const h of historyData) {
        await prisma.appointmentStatusHistory.create({
            data: {
                appointment: { connect: { id: h.apt                    } },
                user:        { connect: { id: userMapFull[h.email]     } },
                oldStatus:   h.old,
                status:      h.cur,
                comment:     h.comment,
                changedAt:   daysAgo(h.days),
            },
        });
    }
    console.log("  ✓ Status history created (22 records)");

    // ============================================================
    // 14. REVIEWS — only for COMPLETED appointments
    // NOTE: professional relation (updated field name)
    // ============================================================
    await prisma.review.create({
        data: {
            user:         { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            professional: { connect: { id: profileMap["Medical Biohacking Consultant"]    } },
            appointment:  { connect: { id: apt4.id } },
            rating: 5,
            comment: "Guillermo knows exactly what he is doing. Microfractures closed in 48 hours and the dorsal seal is perfect.",
        },
    });
    await prisma.review.create({
        data: {
            user:         { connect: { id: userMapFull["carlos@k3rnel.com"]   } },
            professional: { connect: { id: profileMap["Cybernetic Prosthetics Designer"]  } },
            appointment:  { connect: { id: apt5.id } },
            rating: 4,
            comment: "Alfonso found the backdoor in under 40 minutes. Taking off one point — patch took longer than promised, but solid result.",
        },
    });
    await prisma.review.create({
        data: {
            user:         { connect: { id: userMapFull["johan@k3rnel.com"]    } },
            professional: { connect: { id: profileMap["Cybernetic Prosthetics Designer"]  } },
            appointment:  { connect: { id: apt12.id } },
            rating: 5,
            comment: "Rehabilitation session was thorough. Alfonso took extra time to explain the neural adaptation process. The glitches are completely gone.",
        },
    });
    console.log("  ✓ Reviews created (3)");

    console.log("\n K3RNEL — Seed completed.");
    console.log("   Users: 8 (1 admin, 5 professionals, 3 clients, 1 inactive)");
    console.log("   Professional profiles: 5 (1 unavailable)");
    console.log("   Service categories: 6 (1 inactive)");
    console.log("   Specialties: 9 (1 inactive)");
    console.log("   Services: 11 (1 inactive)");
    console.log("   Body parts: 7 | Implant categories: 5 | Implants: 26");
    console.log("   Appointments: 12 (all statuses — presential and virtual)");
    console.log("   Status history: 22 | Reviews: 3");
}

main()
    .catch((e) => { console.error("Seed error:", e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });