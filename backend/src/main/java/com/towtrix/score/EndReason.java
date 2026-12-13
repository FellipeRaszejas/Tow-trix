package com.towtrix.score;

/** Motivo do fim da partida. Os nomes são os mesmos do engine do frontend (EndReason em constants.js). */
public enum EndReason {
    /** O cronômetro zerou. */
    TIME_UP,
    /** A peça nova nasceu em cima de blocos. */
    BLOCK_OUT,
    /** A peça foi fixada inteira acima da área visível. */
    LOCK_OUT,
    /** O jogador encerrou ou reiniciou a partida pelo menu de pausa. */
    QUIT
}
