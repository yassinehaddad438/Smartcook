import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AlertTriangle, ChefHat, Clock, Flame, List, PieChart, Search } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { RootStackParamList } from "../navigation";
type BienvenuScreenProp = NativeStackNavigationProp<RootStackParamList, "bienvenu">;


import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';


// --- CONFIGURATION GLOBALE ---
const PRIMARY_COLOR = '#160ef6ff';     // Orange (Boutons, Tags Anti-Gaspillage)
const SECONDARY_COLOR = '#205375';   // Bleu foncé (Texte secondaire, Tags Complète)
const TEXT_COLOR = '#12033C';        // Noir/Bleu très foncé (Titres principaux)
const BG_COLOR = '#1485d507';          // Gris très clair (Arrière-plan général)
const WHITE = '#fbfbfbf2';             // Blanc

// Note: Replace with your actual key in a secure manner for production!
const apiKey = "AIzaSyCcn1K4I3J8ogzLcFxfY9m2vBN4dDq-_2c"; 
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

// --- DÉFINITIONS TYPESCRIPT ---
interface Nutrition {
  calories: number;
  proteines: number; // en grammes (g)
  glucides: number;  // en grammes (g)
  lipides: number;   // en grammes (g)
}

interface Recette {
  nom: string;
  tempsPreparationMinutes: number;
  difficulte: "Facile" | "Moyenne" | "Difficile";
  etapes: string[];
  typeRecette: "Anti-Gaspillage" | "Complète";
  ingredientsManquants?: string[];
  nutrition: Nutrition; // Champ imbriqué
}

interface RecipeSchema {
  type: "ARRAY";
  items: {
    type: "OBJECT";
    properties: {
      nom: { type: "STRING"; description: string };
      tempsPreparationMinutes: { type: "INTEGER"; description: string };
      difficulte: { type: "STRING"; enum: ["Facile", "Moyenne", "Difficile"]; description: string };
      etapes: { type: "ARRAY"; items: { type: "STRING" }; description: string };
      typeRecette: { type: "STRING"; enum: ["Anti-Gaspillage", "Complète"]; description: string };
      ingredientsManquants: { type: "ARRAY"; items: { type: "STRING" }; description: string };
      // AJOUT: Nutrition comme objet imbriqué
      nutrition: {
        type: "OBJECT";
        properties: {
          calories: { type: "INTEGER"; description: "Nombre total de calories estimé par portion." };
          proteines: { type: "INTEGER"; description: "Quantité de protéines en grammes (g) par portion." };
          glucides: { type: "INTEGER"; description: "Quantité de glucides en grammes (g) par portion." };
          lipides: { type: "INTEGER"; description: "Quantité de lipides en grammes (g) par portion." };
        };
        required: ["calories", "proteines", "glucides", "lipides"];
        description: "Détails nutritionnels estimés par portion."
      };
    };
    required: string[];
  };
}

// Schéma JSON pour garantir une réponse structurée de Gemini
const recipeSchema: RecipeSchema = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      nom: { type: "STRING", description: "Nom attrayant de la recette." },
      tempsPreparationMinutes: { type: "INTEGER", description: "Temps de préparation estimé en minutes." },
      difficulte: { 
        type: "STRING", 
        enum: ["Facile", "Moyenne", "Difficile"],
        description: "Niveau de difficulté de la recette."
      },
      etapes: { 
        type: "ARRAY", 
        items: { type: "STRING" },
        description: "Liste des étapes détaillées pour la préparation." 
      },
      typeRecette: { 
        type: "STRING", 
        enum: ["Anti-Gaspillage", "Complète"],
        description: "Type de recette générée selon les instructions."
      },
      ingredientsManquants: {
        type: "ARRAY",
        items: { type: "STRING" },
        description: "Liste des 1 ou 2 ingrédients clés manquants si la recette est 'Complète'. Laisser vide si aucun ingrédient ne manque ou si la recette est 'Anti-Gaspillage'."
      },
      nutrition: {
        type: "OBJECT",
        properties: {
          calories: { type: "INTEGER", description: "Nombre total de calories estimé par portion." },
          proteines: { type: "INTEGER", description: "Quantité de protéines en grammes (g) par portion." },
          glucides: { type: "INTEGER", description: "Quantité de glucides en grammes (g) par portion." },
          lipides: { type: "INTEGER", description: "Quantité de lipides en grammes (g) par portion." },
        },
        required: ["calories", "proteines", "glucides", "lipides"],
        description: "Détails nutritionnels estimés par portion."
      },
    },
    required: ["nom", "tempsPreparationMinutes", "difficulte", "etapes", "typeRecette", "nutrition"],
  }
};

const delay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

// --- COMPOSANT PRINCIPAL ---
export default function App() {
  const [ingredients, setIngredients] = useState<string>('');
  const [recettes, setRecettes] = useState<Recette[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const buildPrompt = (ingredientsString: string): string => {
    return `
      En tant que chef expert en cuisine anti-gaspillage, proposez 3 recettes innovantes et délicieuses en vous basant uniquement sur la liste d'ingrédients suivants : "${ingredientsString}".
      Pour chaque proposition, respectez les règles suivantes :
      1. Deux recettes doivent être de type "Anti-Gaspillage" : elles DOIVENT être réalisables UNIQUEMENT avec les ingrédients listés, sans aucun ingrédient supplémentaire.
      2. Une recette doit être de type "Complète" : c'est une recette idéale qui nécessite UN SEUL ou DEUX ingrédients clés qui pourraient manquer. Si elle nécessite des ingrédients manquants, listez-les dans le champ 'ingredientsManquants'. Si elle ne manque de rien, laissez 'ingredientsManquants' vide.
      3. Fournissez une estimation du nombre total de calories, ainsi que les grammes de protéines, de glucides et de lipides pour la portion proposée.
      Veuillez formater votre réponse strictement comme un tableau JSON en respectant le schéma fourni.
    `;
  };

  const generateRecettes = useCallback(async (): Promise<void> => {
    if (!ingredients.trim()) {
      setError("Veuillez saisir au moins un ingrédient pour commencer.");
      return;
    }

    setLoading(true);
    setError(null);
    setRecettes([]);

    const userPrompt = buildPrompt(ingredients.trim());

    const payload = {
      contents: [{ parts: [{ text: userPrompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: recipeSchema,
        temperature: 0.8,
      }
    };

    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`Erreur HTTP: ${response.status}`);
        }

        const result = await response.json();

        const candidate = result.candidates?.[0];
        if (candidate && candidate.content?.parts?.[0]?.text) {
          const jsonString = candidate.content.parts[0].text;
          const parsedRecettes: Recette[] = JSON.parse(jsonString);

          if (Array.isArray(parsedRecettes) && parsedRecettes.length > 0) {
            setRecettes(parsedRecettes);
            setLoading(false);
            return;
          } else {
            throw new Error("L'IA n'a pas retourné une liste de recettes valide.");
          }
        } else {
          throw new Error("Réponse de l'API incomplète ou vide.");
        }
      } catch (e: unknown) {
        attempts++;
        console.error(`Tentative ${attempts} échouée:`, e);
        const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue';

        if (attempts < maxAttempts) {
          await delay(2 ** attempts * 1000);
        } else {
          setError(`Échec de la génération des recettes après ${maxAttempts} tentatives. Détail : ${errorMessage}`);
          setLoading(false);
        }
      }
    }
  }, [ingredients]);

  // Nouveau composant d'affichage nutritionnel
  const NutritionFacts = ({ nutrition }: { nutrition: Nutrition }) => (
    <View style={styles.nutritionBox}>
      <View style={styles.nutritionHeader}>
        <PieChart size={18} color={SECONDARY_COLOR} style={{ marginRight: 6 }} />
        <Text style={styles.nutritionTitle}>Valeurs Nutritionnelles (Estimées)</Text>
      </View>
      <View style={styles.nutritionGrid}>
        <View style={styles.nutritionItem}>
          <Text style={styles.macroValue}>{nutrition.calories}</Text>
          <Text style={styles.macroLabel}>Calories (Kcal)</Text>
        </View>
        <View style={styles.nutritionItem}>
          <Text style={styles.macroValue}>{nutrition.proteines} g</Text>
          <Text style={styles.macroLabel}>Protéines</Text>
        </View>
        <View style={styles.nutritionItem}>
          <Text style={styles.macroValue}>{nutrition.glucides} g</Text>
          <Text style={styles.macroLabel}>Glucides</Text>
        </View>
        <View style={styles.nutritionItem}>
          <Text style={styles.macroValue}>{nutrition.lipides} g</Text>
          <Text style={styles.macroLabel}>Lipides</Text>
        </View>
      </View>
    </View>
  );

  // Composant pour afficher une seule recette
  const RecetteCard = ({ recette }: { recette: Recette }) => {
    const isAntiGaspillage = recette.typeRecette === "Anti-Gaspillage";
    const tagColor = isAntiGaspillage ? PRIMARY_COLOR : SECONDARY_COLOR;
    const headerColor = isAntiGaspillage ? 'rgba(246, 107, 14, 0.1)' : 'rgba(32, 83, 117, 0.1)';
    const missingBorder = '#EF4444';

    return (
      <View style={styles.card}>
        {/* En-tête de la carte */}
        <View style={[styles.cardHeader, { backgroundColor: headerColor }]}>
          <ChefHat size={20} color={tagColor} style={{ marginRight: 8 }} />
          <Text style={styles.cardTitle}>{recette.nom}</Text>
        </View>

        <View style={styles.cardContent}>
          {/* Métadonnées (Temps & Difficulté SEULEMENT) */}
          <View style={styles.metadataRow}>
            <View style={[styles.tag, { backgroundColor: tagColor }]}>
              <Text style={styles.tagText}>{recette.typeRecette}</Text>
            </View>
            <View style={styles.metadataDetails}>
              <View style={styles.metadataItem}>
                <Clock size={16} color="#F59E0B" />
                <Text style={styles.metadataText}>{recette.tempsPreparationMinutes} min</Text>
              </View>
              <View style={styles.metadataItem}>
                <Flame size={16} color="#EF4444" />
                <Text style={styles.metadataText}>{recette.difficulte}</Text>
              </View>
              {/* NOTE: Les calories ont été retirées d'ici */}
            </View>
          </View>

          {/* Ingrédients manquants (si applicable) */}
          {!isAntiGaspillage && recette.ingredientsManquants && recette.ingredientsManquants.length > 0 && (
            <View style={[styles.missingBox, { borderColor: missingBorder }]}>
              <View style={styles.missingTitleContainer}>
                <AlertTriangle size={16} color={missingBorder} style={{ marginRight: 6 }} />
                <Text style={styles.missingTitle}>Ingrédient(s) clé(s) manquant(s) :</Text>
              </View>
              {recette.ingredientsManquants.map((ing: string, index: number) => (
                <Text key={index} style={styles.missingText}>• {ing}</Text>
              ))}
            </View>
          )}

          {/* Étapes de préparation */}
          <View style={styles.stepsContainer}>
            <View style={styles.stepsHeader}>
              <List size={16} color={TEXT_COLOR} style={{ marginRight: 6 }} />
              <Text style={styles.stepsTitle}>Étapes de Préparation</Text>
            </View>
            {recette.etapes.map((etape: string, index: number) => (
              <View key={index} style={styles.stepItem}>
                <Text style={styles.stepNumber}>{index + 1}.</Text>
                <Text style={styles.stepText}>{etape}</Text>
              </View>
            ))}
          </View>

          {/* NOUVEL EMPLACEMENT POUR LA NUTRITION */}
          <NutritionFacts nutrition={recette.nutrition} />

        </View>
      </View>
    );
  };

  const handleHeaderPress = () => {
    // Optional: navigate somewhere or trigger something
    console.log("Header pressed!");
  };
  const navigation = useNavigation<BienvenuScreenProp>();
  

  return (
      
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
  <TouchableOpacity
    onPress={() => navigation.navigate("tabs")}
    style={styles.backButton}
    activeOpacity={0.8}
  >
    <Text style={styles.backButtonText}>←</Text>
  </TouchableOpacity>  


        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* En-tête */}
          <View style={styles.header}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoIcon}>👨‍🍳</Text>
            </View>
            <Text style={styles.appTitle}>SmartCook</Text>
            <Text style={styles.subtitle}>
              Votre assistant de recettes anti-gaspillage propulsé par IA
            </Text>
          </View>

          {/* Section de Saisie des Ingrédients */}
          <View style={styles.inputSection}>
            <Text style={styles.sectionTitle}>
              Quels ingrédients avez-vous ?
            </Text>
            <Text style={styles.sectionDescription}>
              Découvrez des recettes personnalisées à partir de vos ingrédients disponibles
            </Text>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}>
                <Search size={20} color="#666" />
              </View>
              <TextInput
                style={styles.textInput}
                multiline
                numberOfLines={4}
                placeholder="Exemple : 3 pommes de terre, un reste de poulet rôti, 1 oignon, un peu de crème fraîche..."
                placeholderTextColor="#999"
                value={ingredients}
                onChangeText={setIngredients}
                editable={!loading}
              />
            </View>

            <TouchableOpacity
              onPress={generateRecettes}
              disabled={loading || !ingredients.trim()}
              style={[styles.button, (loading || !ingredients.trim()) && styles.buttonDisabled]}
              activeOpacity={0.9}
            >
              {loading ? (
                <ActivityIndicator color={WHITE} size="small" />
              ) : (
                <Text style={styles.buttonText}>GÉNÉRER DES RECETTES</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Section des Résultats */}
          <View style={styles.resultsSection}>
            {error && (
              <View style={styles.errorBox}>
                <AlertTriangle size={20} color="#DC2626" style={{ marginRight: 8 }} />
                <View style={styles.errorContent}>
                  <Text style={styles.errorTitle}>Erreur de génération</Text>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              </View>
            )}

            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.loadingTitle}>L'IA prépare vos recettes...</Text>
                <Text style={styles.loadingText}>Cela peut prendre quelques secondes</Text>
              </View>
            )}

            {recettes.length > 0 && (
              <View style={styles.recettesList}>
                <Text style={styles.resultsTitle}>
                  Vos Propositions de Recettes ({recettes.length})
                </Text>
                {recettes.map((recette: Recette, index: number) => (
                  <RecetteCard key={index} recette={recette} />
                ))}
              </View>
            )}

            {recettes.length === 0 && !loading && !ingredients.trim() && (
              <View style={styles.placeholderBox}>
                <Text style={styles.placeholderEmoji}>🥕</Text>
                <Text style={styles.placeholderTitle}>Commencez votre aventure culinaire</Text>
                <Text style={styles.placeholderText}>
                  Saisissez vos ingrédients pour obtenir des idées de recettes personnalisées
                </Text>
              </View>
            )}
          </View>

          {/* Information Section */}
          {recettes.length === 0 && !loading && (
            <View style={styles.tipsContainer}>
              <Text style={styles.tipsTitle}>💡 Comment ça marche ?</Text>
              <View style={styles.tipItem}>
                <Text style={styles.tipIcon}>1.</Text>
                <Text style={styles.tipText}>Entrez tous les ingrédients que vous avez sous la main</Text>
              </View>
              <View style={styles.tipItem}>
                <Text style={styles.tipIcon}>2.</Text>
                <Text style={styles.tipText}>L'IA génère 2 recettes anti-gaspillage utilisant uniquement ces ingrédients</Text>
              </View>
              <View style={styles.tipItem}>
                <Text style={styles.tipIcon}>3.</Text>
                <Text style={styles.tipText}>+ 1 recette complète nécessitant 1-2 ingrédients supplémentaires</Text>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      
    
  );
}

         
  

// --- STYLING REACT NATIVE (Optimisé et Simplifié) ---
const FONT_SIZES = {
    title: 22,
    subtitle: 14,
    text: 14,
    small: 12,
    large: 32,
};

const commonShadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.1,
  shadowRadius: 12,
  elevation: 4,
};

const styles = StyleSheet.create({
  // Global & Layout
 
  container: { flex: 1, },
  scrollContainer: { flexGrow: 1, paddingVertical: 20 },
  backButton: {
  position: "absolute",
  top: 50,          // adjust if needed
  left: 20,
  zIndex: 100,
  backgroundColor: "rgba(0,0,0,0.6)",
  padding: 10,
  borderRadius: 20,
},

backButtonText: {
  color: "#fff",
  fontSize: 18,
  fontWeight: "bold",
},


  // Header
  header: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 20 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: TEXT_COLOR,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    ...commonShadow, shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  logoIcon: { fontSize: 36 },
  appTitle: {
    fontSize: FONT_SIZES.large, fontWeight: 'bold', color: TEXT_COLOR,
    marginBottom: 8, letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: FONT_SIZES.subtitle, color: SECONDARY_COLOR,
    fontStyle: 'italic', fontWeight: '500', textAlign: 'center',
  },

  // Input Section
  inputSection: {
    backgroundColor: WHITE, marginHorizontal: 20, borderRadius: 24, padding: 24,
    ...commonShadow, marginBottom: 30,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.title, fontWeight: '600', color: TEXT_COLOR, marginBottom: 8,
  },
  sectionDescription: {
    fontSize: FONT_SIZES.text, color: '#666', marginBottom: 20,
  },
  inputGroup: {
    flexDirection: 'row', alignItems: 'flex-start', backgroundColor: BG_COLOR,
    borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: '#E9ECEF',
    overflow: 'hidden',
  },
  inputIcon: {
    paddingHorizontal: 16, paddingVertical: 16, backgroundColor: '#EEEEEE',
    borderRightWidth: 1, borderRightColor: '#E9ECEF',
  },
  textInput: {
    flex: 1, paddingHorizontal: 16, paddingVertical: 16, fontSize: 16,
    color: TEXT_COLOR, fontWeight: '500', minHeight: 100, textAlignVertical: 'top',
  },
  button: {
    backgroundColor: PRIMARY_COLOR, borderRadius: 16, paddingVertical: 18,
    alignItems: 'center', ...commonShadow, shadowColor: PRIMARY_COLOR, shadowOpacity: 0.3,
  },
  buttonDisabled: { backgroundColor: '#CCCCCC', shadowColor: '#CCCCCC' },
  buttonText: { color: WHITE, fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },

  // Results Section
  resultsSection: { paddingHorizontal: 20 },
  resultsTitle: {
    fontSize: FONT_SIZES.title, fontWeight: '600', color: TEXT_COLOR, marginBottom: 20,
  },
  recettesList: { marginBottom: 20 },

  // Recipe Card
  card: {
    backgroundColor: WHITE, borderRadius: 16, marginBottom: 20, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E9ECEF', ...commonShadow,
  },
  cardHeader: { padding: 20, flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: TEXT_COLOR, flex: 1 },
  cardContent: { padding: 20, paddingTop: 0 },
  metadataRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16,
  },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontSize: FONT_SIZES.small, fontWeight: '600', color: WHITE },
  metadataDetails: { flexDirection: 'row', alignItems: 'center' },
  metadataItem: { flexDirection: 'row', alignItems: 'center', marginLeft: 16 },
  metadataText: { fontSize: FONT_SIZES.small, color: '#666', marginLeft: 4 },

  // Missing Ingredients Box
  missingBox: {
    padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: '#EF4444',
  },
  missingTitleContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  missingTitle: { fontWeight: '700', fontSize: FONT_SIZES.text, color: '#DC2626' },
  missingText: { fontSize: 13, color: '#DC2626', marginLeft: 20 },

  // Steps
  stepsContainer: { marginTop: 8, marginBottom: 16 },
  stepsHeader: {
    flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF', paddingBottom: 8, marginBottom: 12,
  },
  stepsTitle: { fontSize: 16, fontWeight: '600', color: TEXT_COLOR },
  stepItem: { flexDirection: 'row', marginBottom: 10 },
  stepNumber: { fontSize: FONT_SIZES.text, fontWeight: '600', color: SECONDARY_COLOR, width: 25 },
  stepText: { fontSize: FONT_SIZES.text, color: '#0f61e5ff', flex: 1, lineHeight: 20 },

  // --- NUTRITION SECTION ---
  nutritionBox: {
    backgroundColor: 'rgba(32, 83, 117, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(32, 83, 117, 0.1)',
  },
  nutritionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  nutritionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: SECONDARY_COLOR,
  },
  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nutritionItem: {
    alignItems: 'center',
    width: '23%', // Pour 4 colonnes
  },
  macroValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: TEXT_COLOR,
    marginBottom: 4,
  },
  macroLabel: {
    fontSize: FONT_SIZES.small,
    color: SECONDARY_COLOR,
    textAlign: 'center',
  },
  // Error, Loading, Placeholder (styles inchangés)
  errorBox: {
    flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: '#FEE2E2',
    borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: '#FECACA',
  },
  errorContent: { flex: 1 },
  errorTitle: { fontWeight: '700', color: '#DC2626', marginBottom: 4, fontSize: 16 },
  errorText: { color: '#DC2626', fontSize: FONT_SIZES.text },
  loadingContainer: {
    alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: WHITE,
    borderRadius: 16, ...commonShadow, marginBottom: 20,
  },
  loadingTitle: { marginTop: 16, fontSize: 18, color: TEXT_COLOR, fontWeight: '600' },
  loadingText: { marginTop: 4, fontSize: FONT_SIZES.text, color: '#666' },
  placeholderBox: {
    padding: 40, backgroundColor: WHITE, borderRadius: 16, alignItems: 'center',
    justifyContent: 'center', ...commonShadow,
  },
  placeholderEmoji: { fontSize: 48, marginBottom: 16 },
  placeholderTitle: {
    fontSize: 18, color: TEXT_COLOR, fontWeight: '600', marginBottom: 8, textAlign: 'center',
  },
  placeholderText: {
    fontSize: FONT_SIZES.text, color: '#666', textAlign: 'center', lineHeight: 20,
  },
  tipsContainer: {
    backgroundColor: 'rgba(32, 83, 117, 0.08)', marginHorizontal: 20, borderRadius: 16,
    padding: 20, marginBottom: 30,
  },
  tipItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  tipsTitle: {
    fontSize: 16, fontWeight: 'bold', color: SECONDARY_COLOR, marginBottom: 15,
  },
  tipIcon: {
    fontSize: FONT_SIZES.text, fontWeight: 'bold', color: SECONDARY_COLOR, width: 20, marginRight: 10,
  },
  tipText: {
    fontSize: FONT_SIZES.text, color: SECONDARY_COLOR, flex: 1, fontWeight: '500', lineHeight: 20,
  },
  menu: {
  position: "absolute",
  bottom: 50,              
  width: "100%",           
  justifyContent: "space-evenly", 
  alignItems: "center",
  flexDirection: "row",
  },
  image: {
    width: 50,
    height: 50,
    borderRadius: 25,
    color: 'orange',
  },


});