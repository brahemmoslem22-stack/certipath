import './setup';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Domaine, Niveau } from '@prisma/client';
import {
  ajusterDuree,
  construireParcours,
  contientCycle,
  triTopologique,
} from '../src/services/parcours-generator.service';
import type { NoeudCertification } from '../src/types';

/** Petit catalogue de test : CLF → SAA → SAP, AZ-900 → AZ-104, KCNA → CKA. */
function noeud(
  id: number,
  code: string,
  niveau: Niveau,
  domaine: Domaine,
  coutTND: number,
  prerequisIds: number[] = [],
  dureeMois = 1,
): NoeudCertification {
  return { id, nom: code, code, niveau, domaine, coutTND, dureeMois, prerequisIds };
}

const CATALOGUE: NoeudCertification[] = [
  noeud(1, 'CLF', 'DEBUTANT', 'CLOUD', 310),
  noeud(2, 'SAA', 'INTERMEDIAIRE', 'CLOUD', 470, [1], 3),
  noeud(3, 'SAP', 'AVANCE', 'CLOUD', 930, [2], 5),
  noeud(4, 'AZ-900', 'DEBUTANT', 'CLOUD', 310),
  noeud(5, 'AZ-104', 'INTERMEDIAIRE', 'CLOUD', 510, [4], 3),
  noeud(6, 'KCNA', 'DEBUTANT', 'DEVOPS', 780),
  noeud(7, 'CKA', 'AVANCE', 'DEVOPS', 1380, [6], 3),
];
const parId = new Map(CATALOGUE.map((n) => [n.id, n]));

describe('ajusterDuree', () => {
  it('garde la durée de référence à 6 h par semaine', () => {
    assert.equal(ajusterDuree(2, 6), 2);
  });
  it('double la durée quand on révise deux fois moins', () => {
    assert.equal(ajusterDuree(2, 3), 4);
  });
  it('ne descend jamais sous 0,5 mois', () => {
    assert.equal(ajusterDuree(1, 60), 0.5);
  });
});

describe('triTopologique', () => {
  it('place toujours un prérequis avant la certification qui en dépend', () => {
    const ordre = triTopologique(new Set([3, 2, 1]), parId).map((n) => n.code);
    assert.deepEqual(ordre, ['CLF', 'SAA', 'SAP']);
  });
  it('à égalité, commence par le niveau le plus bas puis le moins cher', () => {
    const ordre = triTopologique(new Set([5, 2, 4, 1]), parId).map((n) => n.code);
    assert.equal(ordre.indexOf('CLF') < ordre.indexOf('SAA'), true);
    assert.equal(ordre.indexOf('AZ-900') < ordre.indexOf('AZ-104'), true);
    assert.deepEqual(ordre.slice(0, 2).sort(), ['AZ-900', 'CLF']);
  });
  it('détecte un cycle dans le catalogue', () => {
    const cyclique = new Map<number, NoeudCertification>([
      [1, noeud(1, 'A', 'DEBUTANT', 'CLOUD', 0, [2])],
      [2, noeud(2, 'B', 'DEBUTANT', 'CLOUD', 0, [1])],
    ]);
    assert.throws(() => triTopologique(new Set([1, 2]), cyclique), /cycle/);
  });
});

describe('construireParcours', () => {
  it('débutant Cloud : certifications du niveau et du niveau au-dessus, dans l’ordre', () => {
    const p = construireParcours(CATALOGUE, {
      niveau: 'DEBUTANT',
      domaine: 'CLOUD',
      budgetMaxTND: 5000,
      heuresSemaine: 6,
    });
    const codes = p.etapes.map((e) => e.code);
    assert.deepEqual(codes.sort(), ['AZ-104', 'AZ-900', 'CLF', 'SAA']);
    assert.equal(p.coutTotalTND, 310 + 470 + 310 + 510);
    assert.equal(p.etapes[0].statut, 'EN_PREPARATION');
    assert.ok(p.etapes.slice(1).every((e) => e.statut === 'A_VENIR'));
  });

  it('exclut une certification hors budget et celles qui en dépendent', () => {
    const p = construireParcours(CATALOGUE, {
      niveau: 'DEBUTANT',
      domaine: 'CLOUD',
      budgetMaxTND: 700,
      heuresSemaine: 6,
    });
    const codes = p.etapes.map((e) => e.code);
    assert.ok(p.coutTotalTND <= 700);
    assert.deepEqual(codes, ['CLF', 'AZ-900']);
    const raisons = Object.fromEntries(p.exclues.map((x) => [x.nom, x.raison]));
    assert.equal(raisons['SAA'], 'BUDGET');
  });

  it('considère comme acquis les prérequis plus faciles que le niveau déclaré', () => {
    const p = construireParcours(CATALOGUE, {
      niveau: 'INTERMEDIAIRE',
      domaine: 'DEVOPS',
      budgetMaxTND: 5000,
      heuresSemaine: 6,
    });
    assert.deepEqual(
      p.etapes.map((e) => e.code),
      ['CKA'],
    );
  });

  it('ajoute un prérequis non acquis même s’il est hors domaine ou hors niveau cible', () => {
    const p = construireParcours(CATALOGUE, {
      niveau: 'AVANCE',
      domaine: 'CLOUD',
      budgetMaxTND: 5000,
      heuresSemaine: 6,
    });
    assert.deepEqual(
      p.etapes.map((e) => e.code),
      ['SAP'],
    );
  });

  it('ajuste la durée totale au temps disponible', () => {
    const p = construireParcours(CATALOGUE, {
      niveau: 'INTERMEDIAIRE',
      domaine: 'DEVOPS',
      budgetMaxTND: 5000,
      heuresSemaine: 3,
    });
    assert.equal(p.dureeTotaleMois, 6);
  });

  it('signale qu’aucune certification ne correspond', () => {
    assert.throws(
      () =>
        construireParcours(CATALOGUE, { niveau: 'DEBUTANT', domaine: 'TELECOM', budgetMaxTND: 5000, heuresSemaine: 6 }),
      /Aucune certification/,
    );
  });
});

describe('contientCycle', () => {
  const liens = [
    { certificationId: 2, prerequisId: 1 },
    { certificationId: 3, prerequisId: 2 },
  ];
  it('refuse qu’une certification soit son propre prérequis', () => {
    assert.equal(contientCycle(liens, 1, [1]), true);
  });
  it('refuse une boucle indirecte (CLF qui dépendrait de SAP)', () => {
    assert.equal(contientCycle(liens, 1, [3]), true);
  });
  it('accepte un prérequis sans boucle', () => {
    assert.equal(contientCycle(liens, 3, [1, 2]), false);
  });
});
