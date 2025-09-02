/**
 * @file coatlUnicode.c
 *
 * This file implements the Unicode handling features of CoATL.
 *
 * @see coatlUnicode.h
 */

#include "../include/coatl.h"
#include "coatlInternal.h"

#include <limits.h>

#define MiniUCD_Char Col_Char
#define MINIUCD_IMPLEMENTATION
#include "../miniucd/miniucd.h"

/*
===========================================================================*//*!
\weakgroup unicode_case Case Mapping and Folding
\{*//*==========================================================================
*/

/*******************************************************************************
 * Unicode Case Predicates
 ******************************************************************************/

/**
 * Check whether the character is lowercase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the character is lowercase.
 *
 * @see Coatl_CharIsUppercase
 * @see Coatl_CharIsTitlecase
 * @see Coatl_CharIsCased
 * @see Coatl_CharToLowercase
 * @see MiniUCD_GetProperty_Lowercase
 */
int
Coatl_CharIsLowercase(
    Col_Char c) /*!< The character to check. */
{
    return MiniUCD_GetProperty_Lowercase(c);
}

/**
 * Check whether the character is uppercase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the character is uppercase.
 *
 * @see Coatl_CharIsLowercase
 * @see Coatl_CharIsTitlecase
 * @see Coatl_CharIsCased
 * @see Coatl_CharToUppercase
 * @see MiniUCD_GetProperty_Uppercase
 */
int
Coatl_CharIsUppercase(
    Col_Char c) /*!< The character to check. */
{
    return MiniUCD_GetProperty_Uppercase(c);
}

/**
 * Check whether the character is cased.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the character is cased.
 *
 * @see Coatl_CharIsLowercase
 * @see Coatl_CharIsUppercase
 * @see Coatl_CharIsTitlecase
 * @see MiniUCD_GetProperty_Cased
 */
int
Coatl_CharIsCased(
    Col_Char c) /*!< The character to check. */
{
    return MiniUCD_GetProperty_Cased(c);
}

/**
 * Check whether the character is titlecase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the character is titlecase.
 *
 * @see Coatl_CharIsLowercase
 * @see Coatl_CharIsUppercase
 * @see Coatl_CharIsCased
 * @see Coatl_CharToTitlecase
 * @see MiniUCD_GetProperty_Simple_Titlecase_Mapping
 */
int
Coatl_CharIsTitlecase(
    Col_Char c) /*!< The character to check. */
{
    return (MiniUCD_GetProperty_Cased(c) 
            && !MiniUCD_GetProperty_Changes_When_Titlecased(c));
}

/**
 * Check whether the rope is cased and lowercase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the rope is lowercase.
 *
 * @see Coatl_CharIsLowercase
 * @see Coatl_CharIsCased
 * @see Coatl_CharToLowercase
 */
int
Coatl_RopeIsLowercase(
    Col_Word r) /*!< The rope to check. */
{
    int isCased = 0;
    Col_RopeIterator it;
    for (Col_RopeIterFirst(it, r); !Col_RopeIterEnd(it); 
            Col_RopeIterNext(it)) {
        Col_Char c = Col_RopeIterAt(it);
        if (Coatl_CharIsCased(c)) {
            isCased = 1;
            if (!Coatl_CharIsLowercase(c)) return 0;
        }
    }
    return isCased;
}

/**
 * Check whether the rope is cased and uppercase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the rope is uppercase.
 *
 * @see Coatl_CharIsUppercase
 * @see Coatl_CharIsCased
 * @see Coatl_CharToUppercase
 */
int
Coatl_RopeIsUppercase(
    Col_Word r) /*!< The rope to check. */
{
    int isCased = 0;
    Col_RopeIterator it;
    for (Col_RopeIterFirst(it, r); !Col_RopeIterEnd(it); 
            Col_RopeIterNext(it)) {
        Col_Char c = Col_RopeIterAt(it);
        if (Coatl_CharIsCased(c)) {
            isCased = 1;
            if (!Coatl_CharIsUppercase(c)) return 0;
        }
    }
    return isCased;
}

/**
 * Check whether the rope is cased.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return Whether the rope is cased.
 *
 * @see Coatl_CharIsCased
 */
int
Coatl_RopeIsCased(
    Col_Word r) /*!< The rope to check. */
{
    Col_RopeIterator it;
    for (Col_RopeIterFirst(it, r); !Col_RopeIterEnd(it); 
            Col_RopeIterNext(it)) {
        Col_Char c = Col_RopeIterAt(it);
        if (Coatl_CharIsCased(c)) return 1;
    }
    return 0;
}

/* End of Unicode Case Predicates */


/*******************************************************************************
 * Unicode Case Transform
 ******************************************************************************/

/** @beginprivate @cond PRIVATE */

/**
 * Transform rope using a one-to-one character mapping function.
 *
 * @return The transformed rope.
 */
static Col_Word
MapRope(
    Col_Word r,                     /*!< The rope to transform. */
    Col_Char (*mapProc)(Col_Char))  /*!< The mapping function. */
{
    Col_RopeIterator it, firstUnchanged = COL_ROPEITER_NULL;
    Col_Word strbuf = Col_NewStringBuffer(0, COL_UCS);//TODO optimize buffer length?
    for (Col_RopeIterFirst(it, r); !Col_RopeIterEnd(it); 
            Col_RopeIterNext(it)) {
        Col_Char c = Col_RopeIterAt(it);
        Col_Char mc = mapProc(c);
        if (mc == c) {
            /*
             * Identity, remember position.
             */

            if (Col_RopeIterNull(firstUnchanged)) {
                Col_RopeIterSet(firstUnchanged, it);
            }
            continue;
        }
        if (!Col_RopeIterNull(firstUnchanged)) {
            /*
             * Append unchanged character sequence.
             */

            Col_StringBufferAppendSequence(strbuf, firstUnchanged, it);
            Col_RopeIterSetNull(firstUnchanged);
        }

        /*
         * Append mapped character.
         */

        Col_StringBufferAppendChar(strbuf, mc);
    }
    if (!Col_RopeIterNull(firstUnchanged)) {
        /*
         * Append unchanged character sequence.
         */

        ASSERT(Col_RopeIterEnd(it));
        Col_StringBufferAppendSequence(strbuf, firstUnchanged, it);
    }
    return Col_StringBufferFreeze(strbuf);
}

/**
 * Transform rope using a one-to-many character mapping function.
 *
 * @return The transformed rope.
 */
static Col_Word
TransformRope(
    Col_Word r,                                 /*!< The rope to transform. */
    const int * (*mapProc)(Col_Char, size_t *)) /*!< The mapping function. */
{
    Col_RopeIterator it, firstUnchanged = COL_ROPEITER_NULL;
    Col_Word strbuf = Col_NewStringBuffer(0, COL_UCS);//TODO optimize buffer length?
    for (Col_RopeIterFirst(it, r); !Col_RopeIterEnd(it); 
            Col_RopeIterNext(it)) {
        Col_Char c = Col_RopeIterAt(it);
        size_t length;
        const int *lc = mapProc(c, &length);
        if (length == 0 || (length == 1 && *lc == 0)) {
            /*
             * Identity, remember position.
             */

            if (Col_RopeIterNull(firstUnchanged)) {
                Col_RopeIterSet(firstUnchanged, it);
            }
            continue;
        } 
        if (!Col_RopeIterNull(firstUnchanged)) {
            /*
             * Append unchanged character sequence.
             */

            Col_StringBufferAppendSequence(strbuf, firstUnchanged, it);
            Col_RopeIterSetNull(firstUnchanged);
        }
        if (length == 1) {
            /*
             * Offset, append mapped character.
             */

            ASSERT(*lc != 0);
            Col_StringBufferAppendChar(strbuf, c + *lc);
        } else {
            /*
             * Sequence, append mapped characters.
             */

            while (length--) Col_StringBufferAppendChar(strbuf, 
                    (Col_Char) *lc++);
        }
    }
    if (!Col_RopeIterNull(firstUnchanged)) {
        /*
         * Append unchanged character sequence.
         */

        ASSERT(Col_RopeIterEnd(it));
        Col_StringBufferAppendSequence(strbuf, firstUnchanged, it);
    }
    return Col_StringBufferFreeze(strbuf);
}

/** @endcond @endprivate */

/**
 * Return the simple lowercase mapping of the given character.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return The mapped character.
 *
 * @see Coatl_CharToUppercase
 * @see Coatl_CharToTitlecase
 * @see Coatl_CharIsLowercase
 * @see MiniUCD_GetProperty_Simple_Lowercase_Mapping
 */
Col_Char
Coatl_CharToLowercase(
    Col_Char c) /*!< The character to map. */
{
    return MiniUCD_GetProperty_Simple_Lowercase_Mapping(c);
}

/**
 * Return the simple uppercase mapping of the given character.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return The mapped character.
 *
 * @see Coatl_CharToLowercase
 * @see Coatl_CharToTitlecase
 * @see Coatl_CharIsUppercase
 * @see MiniUCD_GetProperty_Simple_Uppercase_Mapping
 */
Col_Char
Coatl_CharToUppercase(
    Col_Char c) /*!< The character to map. */
{
    return MiniUCD_GetProperty_Simple_Uppercase_Mapping(c);
}

/**
 * Return the simple titlecase mapping of the given character.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return The mapped character.
 *
 * @see Coatl_CharToLowercase
 * @see Coatl_CharToUppercase
 * @see Coatl_CharIsTitlecase
 * @see MiniUCD_GetProperty_Simple_Titlecase_Mapping
 */
Col_Char
Coatl_CharToTitlecase(
    Col_Char c) /*!< The character to map. */
{
    return MiniUCD_GetProperty_Simple_Titlecase_Mapping(c);
}


/**
 * Return the simple case folding of the given character.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * @return The mapped character.
 *
 * @see MiniUCD_GetProperty_Simple_Case_Folding
 */
Col_Char
Coatl_CharToCaseFolded(
    Col_Char c) /*!< The character to map. */
{
    return MiniUCD_GetProperty_Simple_Case_Folding(c);
}

/**
 * Transform the rope to lowercase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * Two modes are available:
 * - full mode: cased characters are transformed into character sequences, 
 *   depending on the UCD property '**Lowercase_Mapping**'
 * - simple mode: cased characters are mapped individually, depending on the
 *   UCD property '**Simple_Lowercase_Mapping**'
 *
 * @return The transformed rope.
 *
 * @see MiniUCD_GetProperty_Lc
 * @see MiniUCD_GetProperty_Slc
 */
Col_Word
Coatl_RopeToLowercase(
    Col_Word r, /*!< The rope to transform. */
    int full)   /*!< Whether to use full or simple mode. */
{
    return full ? TransformRope(r, MiniUCD_GetProperty_Lc)
            : MapRope(r, MiniUCD_GetProperty_Slc);
}

/**
 * Transform the rope to uppercase.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * Two modes are available:
 * - full mode: cased characters are transformed into character sequences, 
 *   depending on the UCD property '**Uppercase_Mapping**'
 * - simple mode: cased characters are mapped individually, depending on the
 *   UCD property '**Simple_Uppercase_Mapping**'
 *
 * @return The transformed rope.
 *
 * @see MiniUCD_GetProperty_Uc
 * @see MiniUCD_GetProperty_Suc
 */
Col_Word
Coatl_RopeToUppercase(
    Col_Word r, /*!< The rope to transform. */
    int full)   /*!< Whether to use full or simple mode. */
{
    return full ? TransformRope(r, MiniUCD_GetProperty_Uc)
            : MapRope(r, MiniUCD_GetProperty_Suc);
}

/**
 * Transform the rope to case folded.
 *
 * Uses the Unicode Character Database (UCD).
 *
 * Two modes are available:
 * - full mode: cased characters are transformed into character sequences, 
 *   depending on the UCD property '**Case_Folding**'
 * - simple mode: cased characters are mapped individually, depending on the
 *   UCD property '**Simple_Case_Folding**'
 *
 * @return The transformed rope.
 *
 * @see MiniUCD_GetProperty_Cf
 * @see MiniUCD_GetProperty_Scf
 */
Col_Word
Coatl_RopeToCaseFolded(
    Col_Word r, /*!< The rope to transform. */
    int full)   /*!< Whether to use full or simple mode. */
{
    return full ? TransformRope(r, MiniUCD_GetProperty_Cf)
            : MapRope(r, MiniUCD_GetProperty_Scf);
}

/* End of Unicode Case Transform */

/* End of Case Mapping and Folding *//*!\}*/
