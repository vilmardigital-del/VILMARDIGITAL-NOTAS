import { Category } from '../types';

export interface SeedSongDefinition {
  docId: string;
  title: string;
  artist: string;
  category: Category;
  youtubeUrl: string;
  content: string;
}

export const ATO_PENITENCIA_SONGS: SeedSongDefinition[] = [
  {
    docId: 'seed_ato_confesso_a_deus',
    title: 'Confesso a Deus',
    artist: 'Liturgia Católica',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=N4bwdBwwhdA',
    content: `[Intro] A  E  F#m  D  E

A          E         F#m
Confesso a Deus todo-poderoso
D         E          A
E a vós, irmãos e irmãs,
   Bm               A
Que pequei muitas vezes
         Bm                E
Por pensamentos, palavras, atos e omissões,
F#m          E/G#
Por minha culpa, tão grande culpa.

A        E         F#m
E peço à Virgem Maria,
    D        E            A
Aos anjos e santos, e a vós, irmãos e irmãs,
    Bm                 E              A    E
Que rogueis por mim a Deus, nosso Senhor.

[Refrão]
A        E      A
Senhor, tende piedade!
D        E      A
Cristo, tende piedade!
D              A
Senhor, tende piedade!
Bm       E      A
Tende piedade de nós!

A        E      A
Senhor, tende piedade!
F#m      Bm     A
Cristo, tende piedade!
D              A
Senhor, tende piedade!
F#m      Bm  E  A
Tende piedade, piedade de nós!`
  },
  {
    docId: 'seed_ato_eu_confesso_a_deus',
    title: 'Eu confesso a Deus',
    artist: 'CNBB / Liturgia',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=D_L4t2HWYuo',
    content: `[Intro] A  D  A  D

A                        E     F#m
Eu confesso a Deus todo-poderoso,
D             E             A
E a vós, irmãos e irmãs,
       Bm                A
Que pequei muitas vezes,
           Bm                  E
Por pensamentos, palavras, atos e omissões,
F#m          E/G#
Por minha culpa,
               A   E   F#m
Tão grande culpa.

A                        E     F#m
E peço à Virgem Maria,
       D               E             A
Aos anjos e santos, e a vós, irmãos e irmãs,
       Bm               E                A   D
Que rogueis por mim a Deus, nosso Senhor.

[Refrão]
D                                  E
Senhor, tende piedade de nós!
D                                  E
Cristo, tende piedade de nós!
D                    A             E
Senhor, tende piedade de nós!

D          A
Amém!`
  },
  {
    docId: 'seed_ato_quero_confessar_a_ti',
    title: 'Quero confessar a ti',
    artist: 'Ministério Amor e Adoração',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=ZcaLePmugTo',
    content: `[Intro] F#m7  D  E  F#m7  D  E

   A7+       F#m    A7+           F#m
Quero confessar a ti, ilumina minh'alma
   Bm7       E4    E   A      E4  E
Eu reconheço: sou pecador!
   A         F#m    A             F#m
Diante de mim eu sei está sempre o meu pecado
   Bm7       E4    E   A      E   E7
Foi contra vós que eu pequei

[Refrão]
   F#m      D   E
Kyrie eleison
   F#m      D9  C#
Christe eleison
   D    C#m    Bm7   E   A    E  E7
Kyrie ele - e - son

   F#m      D   E
Kyrie eleison
   F#m      D9  C#
Christe eleison
   D    C#m    Bm7   E   A
Kyrie ele - e - son`
  },
  {
    docId: 'seed_ato_senhor_tende_piedade',
    title: 'Senhor, tende piedade',
    artist: 'Padre Zezinho',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=o5Jj1b4t6zA',
    content: `[Intro] D  Em  G  A  D

    D        Em
Senhor, tende piedade de nós.
    G          A                    D
Senhor, tende piedade de nós!
    D7      G      Gm     D
Pai de infinita bondade, que a tua vontade,
    Bm       Em    A    Am    D
Se faça verdade no meio de nós!
    D7      G      Gm     D
Pai de infinita bondade, que a tua vontade,
    Bm       Em    A          D
Se faça verdade no meio de nós!

    D        Em
Senhor, tende piedade de nós.
    G          A                    D
Senhor, tende piedade de nós!
    D7     G       Gm       D
Senhor Jesus Cristo, piedade, piedade de mim,
    Bm      Em     A    Am    D
Que não te obedeci nem segui tua voz!
    D7     G       Gm       D
Senhor Jesus Cristo, piedade, piedade de mim,
    Bm      Em     A          D
Que não te obedeci nem segui tua voz!

    D        Em
Senhor, tende piedade de nós.
    G          A                    D
Senhor, tende piedade de nós!
    D7     G       Gm      D
Que teu Espírito Santo nos mostre o caminho,
    Bm      Em     A    Am    D
De paz e justiça, sem ódio e sem dor.
    D7     G       Gm      D
Que teu Espírito Santo nos mostre o caminho,
    Bm      Em     A                 D
De paz e justiça, sem ódio e sem dor.

    D    Gm    D
Senhor! Senhor!`
  },
  {
    docId: 'seed_ato_senhor_tende_piedade_de_nos',
    title: 'Senhor, tende piedade de nós',
    artist: 'Frei Joel Postma',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=Pqow4kJiLKU',
    content: `[Intro] Em  Am  Bm  Em

Em       Am    Bm    Em
Senhor, tende piedade de nós
Em       Am    Bm    Em
Senhor, tende piedade de nós

G        Em    Am    Bm
Cristo, tende piedade de nós
G        Em    Am    Bm
Cristo, tende piedade de nós

Em       Am    Bm    Em
Senhor, tende piedade de nós
Em       Am    Bm    Em
Senhor, tende piedade de nós`
  },
  {
    docId: 'seed_ato_tende_compaixao_de_nos',
    title: 'Tende compaixão de nós',
    artist: 'Pe. José Weber',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=mdtUWMdgPxM',
    content: `[Intro] Gm  Dm  Gm  F  Gm

Gm                  Dm  Gm
Tende compaixão de nós, Senhor!
D#         Dm       Gm
Porque somos pecadores.

Gm                  Dm    Gm
Manifestai, Senhor, a vossa misericórdia!
D#         Dm       Gm
E dai-nos a vossa salvação.

Gm     Dm   Gm
A - a - mém!

[Refrão]
Gm                  Dm      Gm
Senhor, tende piedade de nós!
Gm                  Dm      Gm
Senhor, tende piedade de nós!

D#          Dm    Cm      Gm
Cristo, tende piedade de nós!
D#          Dm    Cm      Gm
Cristo, tende piedade de nós!

Gm                  Dm      Gm
Senhor, tende piedade de nós!
Gm                  Dm      Gm
Senhor, tende piedade de nós!`
  },
  {
    docId: 'seed_ato_coracao_contrito',
    title: 'Coração contrito',
    artist: 'Flavinho',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=DbzbWxYDU_Q',
    content: `[Intro] D  D  G  G

D      Gm6/D       D      A/C#  G/B
Senhor, que viestes salvar os corações
D/C    C
Arrependidos.
Em7    D/F#
Tende piedade de nós
C/E            D
Tende piedade de nós
Am7  D        C    G/B       D  Gm6/D  D  Gm6
Misericórdia, misericórdia Senhor!

D      Gm6/D      D    A/C#
Oh! Cristo, que viestes chamar os
G/B                D/C    C
Pecadores de coração contrito.
Em7    D/F#
Tende piedade de nós
C/E            D
Tende piedade de nós
Am7  D       C     G/B        D    Gm6/D  D  Gm6
Misericórdia, oh! Cristo misericórdia!

D      Gm6/D      D     A/C#
Senhor, que intercedeis por nós
G/B        D/C    C
Junto do Pai das misericórdias.
Em7    D/F#
Tende piedade de nós
C/E            D
Tende piedade de nós
Am7  D        C    G/B       D  Gm6/D  D  Gm6
Misericórdia, misericórdia Senhor!`
  },
  {
    docId: 'seed_ato_coracao_inquieto',
    title: 'Coração inquieto',
    artist: 'Ricardo Sá',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=u1B7mo7ehUc',
    content: `[Intro] Bm  G  A  Bm

Bm    G/B      A/C#     D
Senhor, venho pedir perdão
    G      A     F#m  Bm   Em  F#7
Pois pequei contra Vós
Bm    G/B      A/C#     D
E com meu coração inquieto
    G      A     D
Resolvi voltar

B/D#   Em
E mesmo sem saber como expressar-me
Bm             F#7     Bm   F#7
Peço Vossa misericórdia

[Refrão]
    B7     Em
Senhor, misericórdia
    A      A/C#    D
Cristo, misericórdia
    G          C#m7
Senhor, misericórdia
    F#7        Bm
Meu Pai resolvi voltar!

    B7     Em
Senhor, misericórdia
    A      A/C#    D
Cristo, misericórdia
    G          C#m7
Senhor, misericórdia
    F#7        Bm
Meu Pai resolvi voltar!`
  },
  {
    docId: 'seed_ato_como_a_ovelha_perdida',
    title: 'Como a ovelha perdida',
    artist: 'Comunidade Católica Shalom',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=6H6NYum_Zrc',
    content: `[Intro] G  D/F#  Em  Bm  C  G  C  D  C  G

G          D/F#       Em             Bm
Como a ovelha perdida, pelo pecado ferida
C           D         D#°     Em   D
Eu Te suplico perdão, ó bom pastor

[Refrão]
G          D/F#   Em   Bm   C   Bm
Kyrie eleison! Kyrie eleison!
Am    C    G/B  G
Kyrie Ele - e - ison

G            D/F#
Como o ladrão perdoado
Em                Bm
Encontro o paraíso ao Teu lado
C            D     D#°        Em    D
Lembra-te de mim, pecador, por Tua Cruz

G          D/F#   Em   Bm   C
Christe eleison! Christe eleison!
Bm    Am    C    G/B  G
Christe Ele - e - ison

G            D/F#
Como a pecadora caída
Em                Bm
Derramo aos Teus pés minha vida
C            D        D#°     Em    D
Vê as lágrimas do meu coração e salva-me

G          D/F#   Em   Bm   C   Bm
Kyrie eleison! Kyrie eleison!
Am    C    G/B  G
Kyrie Ele - e - ison`
  },
  {
    docId: 'seed_ato_senhor_eu_estou_aqui',
    title: 'Senhor eu estou aqui',
    artist: 'Liturgia Católica',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=6eQ8GyPSXWY',
    content: `[Intro] C  G7  Am  C7  F  Dm  G7

C       G7       Am    C7
Senhor eu estou aqui,
       F     Dm       G7
Venho te pedir piedade de mim!
      Gm    C    F   Fm
Senhor eu estou aqui,
       C     G7       C   G7
Venho te pedir piedade de mim!

C       G7       Am    C7
Cristo estamos aqui,
       F     Dm       G7
Vimos te pedir piedade de nós!
      Gm    C    F   Fm
Cristo estamos aqui,
       C     G7       C   G7
Vimos te pedir piedade de nós!

C       G7       Am    C7
Senhor eu estou aqui,
       F     Dm       G7
Venho te pedir piedade de mim!
      Gm    C    F   Fm
Senhor eu estou aqui,
       C     G7       C
Venho te pedir piedade de mim!

[Refrão]
F      G     C    Am7   F      G     C
Piedade, piedade, piedade de nós
F      G     C    Am7   F      G     C
Piedade, piedade, piedade de nós`
  },
  {
    docId: 'seed_ato_senhor_que_viestes_salvar',
    title: 'Senhor, que viestes salvar',
    artist: 'Frei Fabreti / Liturgia CNBB',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=3bYRjAyLqnY',
    content: `[Intro] D  A  Bm  G  A  D

   D          A       Bm
Senhor, que viestes salvar
      G               A   D
Os corações arrependidos
   G  Gm     D     Bm     Em     A
Piedade, piedade, piedade de nós
   G  Gm     D     Bm     Em     D
Piedade, piedade, piedade de nós

  D          A      Bm
Ó Cristo, que viestes chamar
        G          A     D
Os pecadores humilhados
   G  Gm     D    Bm     Em   A
Piedade, piedade, piedade de nós
   G  Gm     D    Bm     Em   D
Piedade, piedade, piedade de nós

  D          A       Bm
Senhor, que intercedeis por nós
              G          A   D
Junto a Deus Pai que nos perdoa
   G  Gm     D     Bm      Em   A
Piedade, piedade, piedade de nós
   G  Gm     D     Bm     Em    D
Piedade, piedade, piedade de nós`
  },
  {
    docId: 'seed_ato_senhor_que_viestes_para_perdoar',
    title: 'Senhor, que viestes para perdoar',
    artist: 'Comunidade Recado',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=yY3X_caQRTc',
    content: `[Intro] Em7  Bm7  C  Bm7  Am7  Em7

Em7               Bm7
Senhor, que viestes para perdoar,
C               Bm7
Não para condenar,
Am7                 Em7  Am7   D#°   Em7  Am7  D
Tende piedade de nós.

[Refrão]
      G                  C          Bm7
Senhor, tende piedade de nós,
                 C          Bm7   Am7   Em7  D
Tende piedade de nós, piedade de nós.
      G                  C          Bm7
Senhor, tende piedade de nós,
                 C          Bm7   Am7   Em7  F#°  B7
Tende piedade de nós, piedade de nós.

Em7               Bm7
Cristo, que vos alegrais pelo pecador
C               Bm7
Que se arrepende,
Am7                 Em7  Am7   D#°   Em7  Am7  D
Tende piedade de nós.

      G                  C          Bm7
Cristo, tende piedade de nós,
                 C          Bm7   Am7   Em7  D
Tende piedade de nós, piedade de nós.
      G                  C          Bm7
Cristo, tende piedade de nós,
                 C          Bm7   Am7   Em7  F#°  B7
Tende piedade de nós, piedade de nós.

Em7               Bm7
Senhor, que muito perdoais
C               Bm7
A quem muito ama,
Am7                 Em7  Am7   D#°   Em7  Am7  D
Sois Misericórdia, tende piedade de nós.

      G                  C          Bm7
Senhor, tende piedade de nós,
                 C          Bm7   Am7   Em7  D
Tende piedade de nós, piedade de nós.
      G                  C          Bm7
Senhor, tende piedade de nós,
                 C          Bm7   Am7   Em7
Tende piedade de nós, piedade de nós.`
  },
  {
    docId: 'seed_ato_kyrie_eleison',
    title: 'Kyrie eleison',
    artist: 'JMJ Rio 2013',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=2PiQmYRbTcY',
    content: `[Intro] Bm7  G7+  Bm7  G7+  Bm7  A  G7+

Bm7              A      G7+
Senhor, que viestes salvar
Bm7            A/C#    F#4  F#
Os corações arrependidos

D     D4    D   A/C#
Kyrie e - e - ison,
F#7/A#  F#7   Bm7
Ele - e - ison,
E4    E    A
E - e - ison!
D     D4    D   A/C#
Kyrie e - e - ison,
F#7/A#  F#7   Bm7
Ele - e - ison,
E4    E    A
E - e - ison!

Bm7              A      G7+
Ó Cristo, que viestes chamar
Bm7            A/C#    F#4  F#
Os pecadores humilhados

D     D4    D   A/C#
Christe e - e - ison,
F#7/A#  F#7   Bm7
Ele - e - ison,
E/G#   E    A
E - e - ison!
D     D4    D   A/C#
Christe e - e - ison,
F#7/A#  F#7   Bm7
Ele - e - ison,
E/G#   E    A
E - e - ison!

G#m7         C#7       F#m7   A/B  D7+
Senhor, que intercedeis por nós
F#m7         C#       E/F#   F#
Juntos a Deus Pai que nos perdoa

B     B/D#   E   B/D#
Kyrie e - e - ison,
A#m    D#7    G#m7
Ele - e - ison,
C#4   C#    F#
Ele - e - ison!`
  },
  {
    docId: 'seed_ato_perdao_senhor_tantos_erros_cometi',
    title: 'Perdão, Senhor, tantos erros cometi',
    artist: 'Canto Penitencial Católico',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=_8Fk6BRHR_8',
    content: `[Intro] C  Am  Dm  G  C  Em

          C    Am       Dm     G7   C          Em
Perdão, Senhor, tantos erros cometi, perdão, Senhor,
       F     G7     C  C7
Tantas vezes me omiti.
          F        G/F           Em          Am
Perdão, Senhor, pelos males que causei, pelas coisas que falei,
     Dm          G7            C7
Pelo irmão que eu julguei.
          F        G/F           Em          Am
Perdão, Senhor, pelos males que causei, pelas coisas que falei,
     Dm          G7            C   C7
Pelo irmão que eu julguei.

[Refrão]
   F       G7           Em       Am
Piedade, Senhor, tem piedade, Senhor,
     Dm         G7        C7
Meu pecado vem lavar com seu amor.
   F        G7          Em       Am
Piedade, Senhor, tem piedade, Senhor,
    Dm          G7           C
E liberta minh'alma para o amor.

          C    Am          Dm     G7   C          Em
Perdão, Senhor, porque sou tão pecador, perdão, Senhor,
    F      G7     C  C7
Sou pequeno e sem valor.
            F          G/F            Em           Am
Mas mesmo assim, tu me amas, quero então te entregar meu coração,
     Dm        G7           C7
Suplicar o teu perdão.
            F          G/F            Em           Am
Mas mesmo assim, tu me amas, quero então te entregar meu coração,
     Dm        G7           C   C7
Suplicar o teu perdão.

[Refrão]
   F       G7           Em       Am
Piedade, Senhor, tem piedade, Senhor,
     Dm         G7        C7
Meu pecado vem lavar com seu amor.
   F        G7          Em       Am
Piedade, Senhor, tem piedade, Senhor,
    Dm          G7           C
E liberta minh'alma para o amor.`
  },
  {
    docId: 'seed_ato_pelos_pecados',
    title: 'Pelos pecados',
    artist: 'Liturgia Católica',
    category: 'Ato penitência',
    youtubeUrl: 'https://www.youtube.com/watch?v=PZM_tDMQw7Y',
    content: `[Intro] G  Am  D7  G

G                  Am
Pelos pecados, erros passados
D7                       C          G   G7
Por divisões na tua igreja, ó Jesus

[Refrão]
C        Cm
Senhor piedade, Senhor
G    D      Em
Piedade, Senhor
Am        D        G   D7
Piedade, piedade de nós
C        Cm
Senhor piedade, Senhor
G    D      Em
Piedade, Senhor
Am        D        G
Piedade, piedade de nós

G                      Am
Quem não te aceita, quem te rejeita
D                        C                G   G7
Pode não crer por ver cristãos que vivem mal

C        Cm
Cristo piedade, Cristo
G    D      Em
Piedade, Cristo
Am        D        G   D7
Piedade, piedade de nós
C        Cm
Cristo piedade, Cristo
G    D      Em
Piedade, Cristo
Am        D        G
Piedade, piedade de nós

G                      Am
Hoje se a vida é tão sofrida
D                                      G   G7
Deve-se a culpa à indiferença dos cristãos

C        Cm
Senhor piedade, Senhor
G    D      Em
Piedade, Senhor
Am        D        G   D7
Piedade, piedade de nós
C        Cm
Senhor piedade, Senhor
G    D      Em
Piedade, Senhor
Am        D        G
Piedade, piedade de nós`
  }
];
