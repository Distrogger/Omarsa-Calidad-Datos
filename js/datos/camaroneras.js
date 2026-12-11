/**
 * Normalización, resolución de nombres de camaroneras y clasificación
 * entre Camaroneras Propias de OMARSA vs. Terceros.
 */

const CAMARONERAS_PROPIAS_SET = new Set([
    'Camaronera Cachugran',
    'Camaronera Chongón',
    'Puna',
    'Puna 2',
    'Puerto Inca 1',
    'Puerto Inca 2',
    'Puerto Inca 3',
    'Puerto Inca 4',
    'Taura',
    'Taura 1',
    'Taura 4',
    'OPERADORA Y PROCESADORA DE PRODUCTOS MARINOS OMARSA S.A.'
]);

export function esCamaroneraPropia(nombreNormalizado) {
    if (!nombreNormalizado || nombreNormalizado === 'Desconocida') return false;
    if (CAMARONERAS_PROPIAS_SET.has(nombreNormalizado)) return true;
    const u = nombreNormalizado.toUpperCase();
    return (
        u.includes('CACHUGRAN') ||
        u.includes('CHONGON') ||
        u.includes('CHONGÓN') ||
        u === 'PUNA' ||
        u === 'PUNA 2' ||
        u.startsWith('PUERTO INCA') ||
        u === 'TAURA' ||
        u.startsWith('TAURA ') ||
        u.includes('OMARSA')
    );
}

export function clasificarOrigenCamaronera(nombreNormalizado) {
    if (!nombreNormalizado || nombreNormalizado === 'Desconocida' || nombreNormalizado === 'NO IDENTIFICADA') {
        return 'DESCONOCIDO';
    }
    return esCamaroneraPropia(nombreNormalizado) ? 'PROPIA' : 'TERCERO';
}

export function normalizeCamaroneraName(name) {
    if (!name) return 'Desconocida';
    const clean = name.replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean || clean === '-' || clean === '0' || clean.toUpperCase() === 'N/A' || clean.toUpperCase() === 'CAMARONERA') {
        return 'Desconocida';
    }

    const u = clean.toUpperCase()
        .replace(/\bS\s+A\s+S\b/g, 'SAS')
        .replace(/\bS\s+A\b/g, 'SA')
        .replace(/\bC\s+A\b/g, 'CA')
        .replace(/\bCIA\s+LTDA\b/g, 'CIA LTDA')
        .replace(/\bC\s+LTDA\b/g, 'CIA LTDA')
        .replace(/\bSOCIEDAD\s+ANONIMA\b/g, 'SA');

    if (u.startsWith('OPERADORA Y PROCESADORA DE PRODUCTOS MARINOS')) {
        return 'OPERADORA Y PROCESADORA DE PRODUCTOS MARINOS OMARSA S.A.';
    }

    if (u.includes('ISLACHUP') || u.includes('INCAMGOLD') || u.includes('INCAMGO') || u.includes('INCAMG') || u.includes('CHUPADORES')) {
        return 'CAMARONERA DE LA ISLA CHUPADORES ISLACHUP S.A.';
    }

    if (/^PUERTO\s*INCA\s*1$/.test(u) || u === 'PUERTO INCA') return 'Puerto Inca 1';
    if (/^PUERTO\s*INCA\s*2$/.test(u)) return 'Puerto Inca 2';
    if (/^PUERTO\s*INCA\s*3$/.test(u)) return 'Puerto Inca 3';
    if (/^PUERTO\s*INCA\s*4$/.test(u)) return 'Puerto Inca 4';
    if (u === 'PUNA 2' || u === 'PUNA DOS') return 'Puna 2';
    if (u === 'PUNA' || u === 'CAMARONERA PUNA') return 'Puna';
    if (u === 'TAURA 1') return 'Taura 1';
    if (u.startsWith('TAURA 4')) return 'Taura 4';
    if (u === 'TAURA') return 'Taura';
    if (u === 'CACHUGRAN' || u === 'CAMARONERA CACHUGRAN') return 'Camaronera Cachugran';
    if (u === 'CHONGON' || u === 'CAMARONERA CHONGON') return 'Camaronera Chongón';

    if (u === 'ACHIBROS' || u === 'ACHIBROS SA') return 'ACHIBROS S.A.';
    if (u.includes('ALGARROBOCORP')) return 'CAMARONERA ALGARROBOCORP S.A.';
    if (u === 'ARMATECSA' || u === 'ARMATECSA SA') return 'ARMATECSA S.A.';
    if (u.startsWith('BELLITEC')) return 'BELLITEC S.A.';
    if (u === 'BOSELICORP' || u === 'BOSELICORP SA') return 'BOSELICORP S.A.';
    if (u === 'BOULUSCORP' || u === 'BOULUSCORP SA') return 'BOULUSCORP S.A.';
    if (u.startsWith('CAHUSA')) return 'CAHUSA CAMARONERA HUACAS S.A.';
    if (u === 'CALIMMO' || u === 'CALIMMO SA') return 'CALIMMO S.A.';
    if (u.includes('CAMAJOSE') || u.includes('SAN JOSE')) return 'CAMARONERA SAN JOSE CAMAJOSE S.A.';
    if (u.includes('DELI')) return 'CAMARONERA DELI S.A.';
    if (u.includes('CAMANMOR')) return 'CAMARONERA CAMANMOR S.A.';
    if (u.includes('CAMOLIM') || u.includes('OLIMPIA')) return 'CAMARONERA OLIMPIA CAMOLIM S.A.';
    if (u.includes('PINGUIMAR') || u.includes('PINGUINOS DEL MAR')) return 'CAMARONERA PINGUINOS DEL MAR PINGUIMAR S.A.';
    if (u.includes('ECUASUPRA') || u.includes('SUPRACAMARON')) return 'CAMARONERA SUPRACAMARON ECUADOR ECUASUPRA S.A.';
    if (u.includes('WIJUGA')) return 'CAMARONERA Y AGRICOLA WIJUGA S.A.';
    if (u === 'CASUR' || u === 'CASUR SA') return 'CASUR S.A.';
    if (u === 'LANEC' || u === 'LANEC SA' || u === 'CORP LANEC' || u === 'CORPORACION LANEC SA') return 'CORPORACION LANEC S.A.';
    if (u === 'COSTACAMARON' || u.includes('COSTACAMARON GROUP')) return 'COSTACAMARON GROUP CCG S.A.S.';
    if (u === 'CYBERNIUS' || u === 'CYBERNIUS SA') return 'CYBERNIUS S.A.';
    if (u === 'DISTRISODA' || u === 'DISTRISODA SA') return 'DISTRISODA S.A.';
    if (u === 'ENGUNGAMAR' || u === 'ENGUNGAMAR SA') return 'ENGUNGAMAR S.A.';
    if (u === 'ESCALANTE' || u === 'CAM ESCALANTE') return 'CAMARONERA ESCALANTE';
    if (u.startsWith('ESTDICONST')) return 'ESTDICONST S.A.';
    if (u.startsWith('GREENTRAILCORP')) return 'GREENTRAILCORP S.A.';
    if (u.startsWith('ISCA ISLA')) return 'ISCA ISLA CAMARONERA C.A.';
    if (u.startsWith('KLEVER YAVANNY RUIZ') || u.startsWith('KLEVER YOVANNY RUIZ')) return 'KLEVER YOVANNY RUIZ CABRERA';
    if (u === 'LIMBOMAR' || u === 'LIMBOMAR SA') return 'LIMBOMAR S.A.';
    if (u === 'MALSA' || u === 'PISCICOLA MALSA' || u.includes('PISCICOLA MALECON')) return 'PISCICOLA MALECON S.A. MALSA';
    if (u === 'NICOLLE PRIETO' || u.startsWith('PRIETO MOLINA NICOLLE')) return 'PRIETO MOLINA NICOLLE CAROLINA';
    if (u === 'PANTRUSKO' || u === 'PANTRUSKO SA') return 'PANTRUSKO S.A.';
    if (u.includes('MARYCIELO')) return 'PESQUERA MARYCIELO CIA. LTDA.';
    if (u === 'PRODUMAR' || u === 'PRODUMAR SA') return 'PRODUMAR S.A.';
    if (u === 'ROLESA' || u === 'CAMARONES ROLESA SA') return 'CAMARONES ROLESA S.A.';
    if (u === 'SANTA PRISCILA' || u === 'SANTA PRISCILA SA' || u === 'INDUSTRIAL PESQUERA SANTA PRISCILA SA') {
        return 'INDUSTRIAL PESQUERA SANTA PRISCILA S.A.';
    }
    if (u === 'SATUKIN' || u === 'SATUKIN SA') return 'SATUKIN S.A.';
    if (u.includes('SEMBRIOS BELLA MAR') || u.includes('SAMBELMAR')) return 'SEMBRIOS BELLA MAR S.A. SAMBELMAR';
    if (u.startsWith('VITAPRO') || u === 'VATAPRO') return 'VITAPRO ECUADOR CIA. LTDA.';
    if (u.startsWith('YASIMCORP')) return 'YASIMCORP S.A.';

    return u
        .replace(/\bSA\b/g, 'S.A.')
        .replace(/\bCA\b/g, 'C.A.')
        .replace(/\bCIA LTDA\b/g, 'CIA. LTDA.');
}

export function resolveCamaronera(camPrimary, pisPrimary, camSecondary, pisSecondary) {
    const finalPis = (pisPrimary || pisSecondary || '').toString().trim().toUpperCase().replace(/-/g, '');
    const genericName = 'OPERADORA Y PROCESADORA DE PRODUCTOS MARINOS';

    let rawCam = 'Desconocida';
    if (camPrimary && camPrimary.trim() !== '' && !camPrimary.toUpperCase().includes(genericName)) {
        rawCam = camPrimary.trim();
    } else if (camSecondary && camSecondary.trim() !== '' && !camSecondary.toUpperCase().includes(genericName)) {
        rawCam = camSecondary.trim();
    } else if (camPrimary && camPrimary.trim() !== '') {
        rawCam = camPrimary.trim();
    } else if (camSecondary && camSecondary.trim() !== '') {
        rawCam = camSecondary.trim();
    }

    const finalCam = normalizeCamaroneraName(rawCam);
    const camUpper = finalCam.toUpperCase();

    if (camUpper === 'CAMARONERA PUNA' || camUpper.includes('CAMARONERA PUNA') || camUpper === 'PUNA') {
        if (finalPis.startsWith('PU') && finalPis.length >= 3) {
            const numInca = finalPis.charAt(2);
            if (['1', '2', '3', '4'].includes(numInca)) {
                return 'Puerto Inca ' + numInca;
            }
        }
        if (finalPis.startsWith('PD')) {
            return 'Puna 2';
        }
        return 'Puna';
    }

    return finalCam;
}
