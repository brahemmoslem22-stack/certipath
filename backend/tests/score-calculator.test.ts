import './setup';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculerScorePreparation,
  corrigerExamen,
  plusLongueSerieJours,
} from '../src/services/score-calculator.service';

describe('calculerScorePreparation', () => {
  it('vaut 0 sans tentative', () => {
    assert.equal(calculerScorePreparation([]), 0);
  });
  it('réduit le score tant qu’il y a moins de 3 tentatives', () => {
    assert.equal(calculerScorePreparation([100]), 80);
    assert.equal(calculerScorePreparation([100, 100]), 90);
    assert.equal(calculerScorePreparation([100, 100, 100]), 100);
  });
  it('donne plus de poids aux tentatives récentes', () => {
    const progression = calculerScorePreparation([40, 60, 80]);
    const regression = calculerScorePreparation([80, 60, 40]);
    assert.ok(progression > regression);
    // (40×1 + 60×2 + 80×3) / 6 = 66,67
    assert.equal(progression, 67);
  });
  it('ne garde que les 5 dernières tentatives', () => {
    assert.equal(calculerScorePreparation([0, 0, 0, 100, 100, 100, 100, 100]), 100);
  });
});

describe('plusLongueSerieJours', () => {
  const jour = (n: number, heure = 10) => new Date(Date.UTC(2026, 0, n, heure));
  it('compte les jours consécutifs, pas les tentatives', () => {
    assert.equal(plusLongueSerieJours([jour(1), jour(1, 18), jour(2), jour(3)]), 3);
  });
  it('repart à 1 après un jour sans entraînement', () => {
    assert.equal(plusLongueSerieJours([jour(1), jour(2), jour(4), jour(5), jour(6), jour(7)]), 4);
  });
  it('vaut 0 sans tentative', () => {
    assert.equal(plusLongueSerieJours([]), 0);
  });
});

describe('corrigerExamen', () => {
  const question = (id: number, theme: string, bonne: number) => ({
    id,
    certificationId: 1,
    intitule: `Question ${id}`,
    explications: 'Explication',
    domaineSujet: theme,
    options: [10, 20, 30].map((o) => ({
      id: id * 100 + o,
      questionId: id,
      texte: `Option ${o}`,
      estCorrecte: o === bonne,
    })),
  });
  const questions = [
    question(1, 'Réseau', 10),
    question(2, 'Réseau', 20),
    question(3, 'Sécurité', 30),
    question(4, 'Sécurité', 10),
  ];

  it('calcule le pourcentage de bonnes réponses', () => {
    const r = corrigerExamen(questions, [
      { questionId: 1, optionId: 110 },
      { questionId: 2, optionId: 220 },
      { questionId: 3, optionId: 310 },
      { questionId: 4, optionId: null },
    ]);
    assert.equal(r.bonnesReponses, 2);
    assert.equal(r.scorePourcentage, 50);
  });
  it('compte une question sans réponse comme fausse', () => {
    const r = corrigerExamen(questions, []);
    assert.equal(r.scorePourcentage, 0);
    assert.ok(r.corrections.every((c) => c.optionChoisieId === null && !c.estCorrecte));
  });
  it('détaille les résultats par thème, du plus faible au plus fort', () => {
    const r = corrigerExamen(questions, [
      { questionId: 1, optionId: 110 },
      { questionId: 2, optionId: 220 },
    ]);
    assert.deepEqual(
      r.parTheme.map((t) => [t.theme, t.pourcentage]),
      [
        ['Sécurité', 0],
        ['Réseau', 100],
      ],
    );
  });
  it('indique la bonne réponse sans révéler les autres options comme correctes', () => {
    const r = corrigerExamen([questions[0]], [{ questionId: 1, optionId: 120 }]);
    assert.equal(r.corrections[0].optionCorrecteId, 110);
    assert.ok(!('estCorrecte' in r.corrections[0].options[0]));
  });
});
