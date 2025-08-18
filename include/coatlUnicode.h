/**
 * @file coatlUnicode.h
 *
 * This header file defines the Unicode handling features of CoATL.
 */

#ifndef _COATL_UNICODE
#define _COATL_UNICODE

/*
===========================================================================*//*!
\defgroup unicode Unicode
\{*//*==========================================================================
*/

/*
===========================================================================*//*!
\defgroup unicode_case Case Mapping and Folding

Per-character and rope case mapping and folding following the Unicode standard.

Per-character conversion routines use simple case mapping and folding, i.e. they
only return single characters.

Rope conversion routines can use either simple (single character) or full
(multiple character) mapping and folding. In the latter case the output string
may be larger than the input.

Some routines are direct mapping to Unicode Character Database (UCD) property
accessors.
\{*//*==========================================================================
*/

/***************************************************************************//*!
 * \name Unicode Case Predicates
 ***************************************************************************\{*/

/*
 * Remaining declarations.
 */

EXTERN int              Coatl_CharIsLowercase(Col_Char c);
EXTERN int              Coatl_CharIsUppercase(Col_Char c);
EXTERN int              Coatl_CharIsTitlecase(Col_Char c);
EXTERN int              Coatl_CharIsCased(Col_Char c);
EXTERN int              Coatl_RopeIsLowercase(Col_Word r);
EXTERN int              Coatl_RopeIsUppercase(Col_Word r);
EXTERN int              Coatl_RopeIsCased(Col_Word r);

/* End of Unicode Case Predicates *//*!\}*/


/***************************************************************************//*!
 * \name Unicode Case Transform
 ***************************************************************************\{*/

/*
 * Remaining declarations.
 */

EXTERN Col_Char         Coatl_CharToLowercase(Col_Char c);
EXTERN Col_Char         Coatl_CharToUppercase(Col_Char c);
EXTERN Col_Char         Coatl_CharToTitlecase(Col_Char c);
EXTERN Col_Char         Coatl_CharToCaseFolded(Col_Char c);
EXTERN Col_Word         Coatl_RopeToLowercase(Col_Word r, int full);
EXTERN Col_Word         Coatl_RopeToUppercase(Col_Word r, int full);
EXTERN Col_Word         Coatl_RopeToCaseFolded(Col_Word r, int full);

/* End of Unicode Case Transform *//*!\}*/

/* End of Case Mapping and Folding *//*!\}*/

/* End of Unicode *//*!\}*/

#endif /* _COATL_UNICODE */
