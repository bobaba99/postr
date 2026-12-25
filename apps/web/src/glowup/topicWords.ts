/**
 * The words that tell what a poster is about. The rules that read them are in topicFromTitle.ts.
 *
 * They were tried out on 4,800 real poster titles from figshare and Zenodo: improved on one half, then checked on the
 * other. Rarer phrases, such as "wood dust", came from made-up titles.
 *
 * To add a word, put it in the list of its subject: in `strong` (3 points) when it names the subject by itself, in
 * `hints` (1 point) when it only points there. A "|" or a new line comes between two words. Write the word
 * - in small letters and in the singular: "city" also finds "cities"; a word that ends in s is found as it stands
 * - with its capitals when it is an abbreviation: "DNA" is found in capitals only
 * - with a star when it stands for every word that begins this way: "neuro*"
 * A hyphen counts as a space, and accents make no difference. Then think of phrases where the word means something
 * else, such as "root cause", and add them to MISLEADING_PHRASES: the longest phrase takes its words first. The tests
 * look every word up, and fail when it leads to the drawing of another subject.
 */
import type { TopicId } from '@postr/shared';

export interface Subject {
  /** The drawing its posters get; 'any' while the subject has none of its own. */
  topic: TopicId;
  /** Drawings for a part of the subject: the first one whose words are in the title takes the place of `topic`. */
  narrower?: readonly { topic: TopicId; words: RegExp }[];
  strong: string;
  hints: string;
}

/** Phrases whose words point to the wrong subject. They take these words, and count for none. */
export const MISLEADING_PHRASES = `root cause|root mean square|square root|state of the art|at the heart of|heart of
  bear in mind|in mind|mind the gap|star rating|five star|rising star|all star|star schema|bird's eye|birds eye
  eagle eye|early bird|cell phone|unit cell|flow cell|cut cell|grid cell|particle in cell|cell tower|cell grid|wood dust
  viral marketing|going viral|gone viral|computer virus|natural history of|data lake|salt lake|marine corps|long island
  pacific islander|asia pacific|gold coast|ivory coast|oak ridge|rice university|hot dog|school climate|campus climate
  political climate|organizational climate|organisational climate|climate survey|life history|case history|rhode island
  literature review|learning environment|pilot plant|manufacturing plant|desalination plant|chemical plant|apple watch
  brain drain|brain gain|great depression|leaf node|transmission line|public space|state space|shape memory|house dust
  call for papers|body of knowledge|supplementary material|supplemental material|materials and methods|raw material
  course material|evidence synthesis|research synthesis|knowledge synthesis|qualitative synthesis|synthesis center
  synthesis centre|fitness landscape|energy landscape|time course|course of|of course|reactive oxygen species|visual aid
  conservation law|conservation of mass|conservation of energy|stress strain|shear stress|stress field|stress test
  wind stress|residual stress|stress corrosion|oxidative stress|heat stress|water stress|drought stress|salt stress
  ecological validity|ecological momentary assessment|ecological assessment|plain language|body language|dead sea scroll
  body of water|spectral library|compound library|substance library|chemical library|phage library|saline irrigation
  library preparation|animal model|data for the people|the bigger picture|fruit of|roots of|food for thought|seed money
  seed funding|seed grant|random seed|seed layer|dental root|root canal|aortic root|to bridge the|bridge the gap
  bridging the gap|concrete step|history of the project|power law|zipf's law|scaling law|natural killer|black box
  anatomy of|search ecosystem|research ecosystem|software ecosystem|innovation ecosystem|digital ecosystem|food web
  publishing ecosystem|data ecosystem|open source ecosystem|startup ecosystem|entrepreneurial ecosystem|family tree
  classroom climate|safety climate|nuts and bolts|impacted canine|maxillary canine|canine teeth|canine tooth`;

/** Between two subjects with the same number of points, the title gets the one that stands first here. */
export const SUBJECTS: Readonly<Record<string, Subject>> = {
  animals: {
    topic: 'any',
    narrower: [
      { topic: 'dogs', words: /\b(dogs?|pupp(y|ies)|canines?)\b/i },
      { topic: 'penguins', words: /\bpenguins?\b/i },
      { topic: 'cats', words: /\b(cats?|kittens?|feline)\b/i },
    ],
    strong: `cat|kitten|feline|dog|puppy|canine|pet|companion animal|veterinar*|rabbit|hamster|guinea pig|ferret
      greyhound|purring|animal shelter|livestock|cattle|cow|bovine|heifer|calves|sheep|lamb|ewe|ovine|goat|pig
      piglet|swine|porcine|poultry|chicken|hen|broiler|horse|equine|pony|donkey|camel|alpaca|llama|ruminant|rumen
      animal welfare|animal husbandry|animal health|grazing|wildlife|bird|avian|owl|eagle|falcon|hawk|kestrel|osprey
      vulture|condor|penguin|parrot|songbird|birdsong|seabird|shorebird|waterfowl|raptor|finch|sparrow|warbler
      starling|duck|goose|geese|swan|crow|raven|magpie|corvid|passerine|pigeon|hummingbird|woodpecker|stork|heron
      egret|gull|tern|pelican|puffin|albatross|ostrich|quail|pheasant|nestling|plumage|feather|mammal|primate|monkey
      macaque|chimpanzee|gorilla|orangutan|baboon|lemur|elephant|lion|tiger|leopard|cheetah|jaguar|lynx|puma|cougar
      hyena|wolf|wolves|coyote|dingo|fox|polar bear|brown bear|black bear|grizzly|bear population|panda|deer|moose
      elk|caribou|reindeer|bison|antelope|gazelle|giraffe|zebra|rhino|rhinoceros|hippo|hippopotamus|kangaroo|wallaby
      koala|wombat|possum|marsupial|bat|squirrel|marmot|beaver|otter|badger|hedgehog|porcupine|pangolin|sloth
      mongoose|meerkat|mink|rodent|wild boar|lizard|gecko|iguana|skink|snake|rattlesnake|viper|cobra|tortoise
      crocodile|alligator|frog|toad|tadpole|salamander|newt|amphibian|reptile|insect|bee|honeybee|honey bee
      bumblebee|pollinator|butterfly|moth|ant|termite|wasp|beetle|weevil|aphid|cicada|locust|grasshopper|cockroach
      dragonfly|hoverfly|fruit fly|mosquito|tick|mite|caterpillar|spider|tarantula|scorpion|arthropod|snail|slug
      earthworm|nematode|flatworm|invertebrate|vertebrate|wildlife trade|zoo|nest|nesting|predator|prey|predation
      herbivore|herbivory|carnivore|foraging|poaching|bushmeat|rewilding|protected area|national park|game reserve
      dinosaur|ornitholog*|entomolog*|zoolog*|herpetolog*|animal behaviour|animal behavior|animal movement
      animal communication|camera trap|fauna|domestication|echolocation|endangered species|threatened species
      treefrog|budgerigar|cockatoo|hatchling|crickets|bird migration|burmese python`,
    hints: `herd|animal|species|conservation|taxonomy|speciation|larvae|larval|species distribution|species richness
      species diversity|species conservation|species delimitation|species at risk|new species|invasive species
      biodiversity|habitat|mating`,
  },
  space: {
    topic: 'space',
    strong: `galaxy|galactic|extragalactic|star|stellar|supernova|supernovae|nebula|nebulae|planet|planetary
      exoplanet*|asteroid|comet|cometary|meteor|meteorite|lunar|moon|mars|martian|jupiter|saturn|venus|uranus
      neptune|the sun|solar wind|solar flare|solar corona|solar cycle|solar activity|solar physics
      solar energetic particle|solar eclipse|coronal|coronal mass ejection|coronae|heliospher*|heliophysics
      solar system|sunspot|magnetospher*|ionospher*|geomagnetic|aurora|telescope|astronom*|astrophys*|astrochem*
      astrobiolog*|asteroseismolog*|helioseismolog*|cosmolog*|cosmic|cosmic ray|universe|dark matter|dark energy
      black hole|neutron star|pulsar|quasar|AGN|blazar|seyfert|BL Lac|gamma-ray burst|gravitational wave
      gravitational lensing|redshift|brown dwarf|white dwarf|red giant|M dwarf|dwarf|binary star|X-ray binary
      star formation|star-forming|star cluster|globular cluster|protoplanet*|protostar*|protostell*|YSO|T Tauri
      circumstellar|circumbinary|debris disk|debris disc|transition disk|accretion disk|accretion|interstellar
      milky way|magellanic|JWST|james webb|hubble|spitzer|chandra|XMM-Newton|NuSTAR|herschel|gaia|kepler|TESS|LOFAR
      VLT|VLTI|ALMA|LSST|SKA|SDSS|HARPS|ESO|space weather|spacecraft|space mission|space telescope|space exploration
      space science|space radiation|space station|space debris|outer space|astronaut|microgravity|spaceflight|rocket
      cubesat|nanosatellite|light curve|light curves|young stellar object|chromospher*|starspot|near-earth|night sky
      dark sky|sky survey|planetarium|spectral energy distribution|metallicity|reionization|astronomical data
      molecular cloud|molecular gas|molecular outflow|stellar wind|NGC|narrow-line region|gamma-ray source|gas cloud
      stellar population|solar analog|solar twin|titan's|eclipsing binary|eclipsing binaries|binaries|space tourism
      lyman|galaxy cluster|MeerKAT|cat's eye nebula`,
    hints: `solar|NASA|ESA|orbit|observatory|luminosity|luminous|photometry|photometric|spectral type|flare|dust
      radial velocity|rover|extinction`,
  },
  ocean: {
    topic: 'ocean',
    strong: `ocean|oceanic|oceanograph*|marine|sea|seafloor|seabed|seawater|sea level|sea surface temperature|coral
      reef|coastal|coastline|coast|estuary|estuarine|beach|lagoon|fjord|fish|fishery|fisheries|fishing|shark
      ray-finned|whale|dolphin|porpoise|cetacean|orca|sea turtle|turtle|sea lion|elephant seal|harbour seal
      harbor seal|grey seal|manatee|tiger shark|lionfish|salmon|salmonid|trout|tuna|cod|herring|sardine|anchovy
      mackerel|sturgeon|eel|perch|tilapia|stickleback|cichlid|jellyfish|squid|octopus|cephalopod|oyster|mussel|clam
      bivalve|mollusc|mollusk|shellfish|crab|crayfish|crustacean|shrimp|lobster|krill|copepod|sea urchin|echinoderm
      anemone|cnidarian|plankton|phytoplankton|zooplankton|dinoflagellate|diatom|algae|algal|algal bloom|kelp
      sargassum|seaweed|macroalgae|seagrass|mangrove|tide|tidal|tsunami|lake|river|riverine|riparian|fluvial
      floodplain|streamflow|headwater|watershed|catchment|wetland|freshwater|groundwater|aquifer|water quality
      drinking water|wastewater|wastewater treatment|wastewater treatment plant|stormwater|water treatment
      water resources|water supply|water management|hydrolog*|hydrodynamic|aquatic|aquaculture|aquarium|baltic
      north sea|mediterranean sea|gulf of mexico|gulf stream|great lakes|great barrier reef|deep sea|underwater
      submarine|maritime|shipping|sailing|upwelling|salinity|macroinvertebrate|irrigation|riverbank|octopuses|octopi`,
    hints: `water|stream|atlantic|pacific|island|harbour|harbor|offshore|dam`,
  },
  plants: {
    topic: 'plants',
    narrower: [
      { topic: 'food', words: /\b(food|diet\w*|nutrition\w*|cook\w*|kitchen|recipe\w*|flavou?r\w*|taste|eating)\b/i },
      { topic: 'food', words: /\b(coffee|tea|bread|wine|beer|cheese|milk|meat|snack\w*|chocolate|pizza)\b/i },
    ],
    strong: `plant|forest|forestry|rainforest|woodland|tree|leaf|leaves|root|seed|seedling|flower|flowering|floral
      pollen|pollination|moss|fern|grass|grassland|prairie|savanna|savannah|pasture|meadow|shrub|shrubland
      vegetation|vegetative|canopy|understory|botan*|herbarium|flora|arabidopsis|wheat|maize|corn|rice|barley
      sorghum|millet|oat|soybean|cowpea|chickpea|legume|bean|potato|sweetpotato|sweet potato|cassava|tomato|lettuce
      cotton|sugarcane|sugar beet|canola|sunflower|hemp|palm|bamboo|pine|oak|eucalyptus|spruce|birch|beech|willow
      poplar|conifer|orchid|cactus|lichen|mushroom|truffle|mycelium|crop|cropland|weed|herbicide|germination
      photosynthe*|chlorophyll|chloroplast|stomata|stomatal|phenology|orchard|vineyard|viticultur*|grapevine|garden
      gardening|horticultur*|agricultur*|agronom*|agroforestry|agroecolog*|agri-food|agribusiness|farming|farm
      farmer|harvest|harvesting|hydroponic*|tillage|manure|compost*|vermicompost*|fertilizer|fertiliser
      deforestation|reforestation|timber|medicinal plant|plant extract|rhizosphere|mycorrhiz*|plant pathogen
      green wall|green roof|buttercup|wildflower|plantation|insecticide|food|nutrition*|diet|dietary|eating|meal
      breakfast|lunch|cooking|culinary|gastronom*|recipe|restaurant|fruit|vegetable|banana|apple|berry|strawberry
      blueberry|mango|citrus|grape|avocado|kiwifruit|olive|olive oil|nut|almond|peanut|bread|flour|milk|dairy|cheese
      yogurt|yoghurt|egg|meat|beef|pork|sausage|wine|beer|brewing|coffee|tea|chocolate|cocoa|honey|sugar|fish oil
      vitamin|fermented|probiotic|food safety|food security|food insecurity|food waste|infant formula|breast milk
      gluten|snack|beverage|ice cream|appetite|sensory analysis|houseplant|venus flytrap`,
    hints: `breeding|greenhouse|biochar|soil moisture|fermentation|taste|nutrient|flavour|flavor`,
  },
  brain: {
    topic: 'brain',
    narrower: [
      { topic: 'sleep', words: /\b(sleep\w*|naps?|napping|dream\w*|yawn\w*|insomnia\w*)\b/i },
      { topic: 'sleep', words: /\b(circadian|melatonin|chronotype\w*)\b/i },
    ],
    strong: `brain|neural|neuron|neuronal|neuro*|neural circuit|brain-computer interface|cognition|cognitive|EEG
      fMRI|MEG|tDCS|TMS|cortex|cortical|prefrontal|hippocampus|hippocampal|amygdala|cerebellum|cerebellar|cerebral
      cerebrospinal|thalamus|thalamic|hypothalamus|striatum|striatal|basal ganglia|corpus callosum|synapse|synaptic
      axon|axonal|myelin|dopamine|dopaminergic|serotonin|memory|working memory|attention|attentional|ADHD|autism
      autistic|alzheimer|alzheimer's|dementia|parkinson|parkinson's|huntington's|multiple sclerosis
      amyotrophic lateral sclerosis|epilepsy|epileptic|seizure|schizophrenia|psychosis|depression|depressive|anxiety
      PTSD|OCD|bipolar disorder|mental health|mental illness|mental imagery|psycholog*|psychiatr*|psychotherapy
      psychosocial|psychometric*|psychopatholog*|psychophysic*|emotion|emotional|mood|fear|empathy|happiness
      gratitude|loneliness|suicide|suicidal|addiction|sleep|insomnia|circadian|dreaming|mindfulness|meditation
      consciousness|executive function|theory of mind|the mind|eye movement|eye tracking|gaze|saccade|visual search
      visual perception|visual attention|visual cortex|visual processing|speech perception|face perception
      perceptual|olfactory|inattentional blindness|functional connectivity|effective connectivity|connectome
      connectomics|resting state|deep brain stimulation|optogenetic*|electrophysiolog*|traumatic brain injury
      brain injury|concussion|glioma|glioblastoma|spinal cord|dorsal root ganglion|retinal ganglion cell|nerve root
      place cell|nerve cell|purkinje cell|ganglion cell|glial|glia|astrocyte|microglia|nerve|self-esteem|personality
      aphasia|dyslexia|eating disorder|nap|yawn*|sleepiness`,
    hints: `mental|stress|behavioral|behavioural|decision making|motor|auditory|sensory|reaction time`,
  },
  genes: {
    topic: 'genes',
    strong: `DNA|RNA|mRNA|miRNA|microRNA|lncRNA|siRNA|tRNA|rRNA|gene|geneset|genetic*|genom*|epigen*|transcriptom*
      metagenom*|phylogen*|phylogeograph*|genotyp*|haplotyp*|transcription factor|transcriptional|sequencing|RNA-seq
      ChIP-seq|scRNA-seq|exome|exon|intron|isoform|mutation|mutant|mutagenesis|polymorphism|SNP|GWAS|QTL|eQTL|allele
      allelic|chromosome|chromosomal|chromatin|histone|nucleosome|methylation|CRISPR|Cas9|gene expression
      gene editing|gene therapy|heritability|population genetics|bioinformatic*|omics|multi-omics|plasmid|splicing
      telomere|PCR|qPCR|microsatellite|DNA barcoding|metabarcoding|nanopore|natural selection|inbreeding|transposon
      transposable element|codon|tree of life|evolutionary biology|molecular evolution|genetic engineering
      drosophila|ancient DNA|cophylogen*|phylogenetic tree`,
    hints: `phenotype|phenotypic|evolutionary|variant|hereditary|inherited|hybridization|recombination|enhancer`,
  },
  cells: {
    topic: 'any',
    strong: `cell|bacteria|bacterial|bacterium|microbe|microbial|microbiome|microbiota|microbiolog*|microorganism
      virus|viral|virolog*|virulence|coronavirus|phage|prophage|bacteriophage|fungal|fungi|fungus|yeast|archaea
      cyanobacteria|e. coli|escherichia coli|salmonella|staphylococcus|streptococcus|pseudomonas|mycobacterium
      candida|klebsiella|listeria|helicobacter|bacillus|lactobacillus|biofilm|antibiotic|antimicrobial
      antibiotic resistance|antimicrobial resistance|pathogen|pathogenic|parasite|parasitic|plasmodium|toxoplasma
      trypanosoma|leishmania|stem cell|organoid|spheroid|t cell|b cell|macrophage|neutrophil|lymphocyte|monocyte
      leukocyte|platelet|antibody|antigen|immune|immunity|immunolog*|cytokine|interferon|mitochondria|mitochondrial
      cytoskeleton|actin|microtubule|mitosis|mitotic|meiosis|meiotic|apoptosis|autophagy|extracellular|intracellular
      exosome|vesicle|lysosome|ribosome|cytotoxic*|cytometry|fibroblast|epithelial|endothelial|keratinocyte
      morphogenesis|cell line|cell culture|cell biology|tissue engineering|synthetic biology|embryo|embryonic
      caenorhabditis elegans|c. elegans|fluorescence microscopy|super-resolution microscopy|live cell imaging
      bioimaging`,
    hints: `cellular|in vitro|membrane|inflammation|inflammatory|microscopy|tissue|infection|infectious`,
  },
  history: {
    topic: 'any',
    strong: `historic|historian|historiograph*|archaeolog*|archeolog*|archaeometr*|prehistor*|neolithic|bronze age
      iron age|palaeolithic|paleolithic|mesolithic|medieval|middle ages|early modern|ancient|antiquity|roman
      byzantine|ottoman|egyptian|viking|renaissance|museum|heritage|cultural heritage|manuscripts|papyrus|papyri
      inscription|epigraph*|numismatic*|pottery|digital humanities|humanities|literary|poetry|poem|poet|shakespeare
      theatre|theater|music*|jazz|piano|orchestra|art history|artist|artwork|artistic|arts|painting|sculpture|cinema
      dance|philolog*|TEI|digital edition|critical edition|scholarly edition|philosoph*|theolog*|biblical|mytholog*
      folklore|anthropolog*|ethnograph*|collective memory|cultural memory|holocaust|world war|colonial|colonialism
      slavery|newspaper|rock art|rock painting|burial|cemetery|tomb|temple|monument|visual culture|material culture
      popular culture|violin|guitar|french horn|choir|opera singer|opera house|lithic|stone tool|WWI|WWII
      material memory|memory studies|slave trade`,
    hints: `history|historical|century|archival|art|photography|archives`,
  },
  weather: {
    topic: 'weather',
    strong: `climate|climate change|global warming|greenhouse gas|atmospheric|atmosphere|stratospher*|tropospher*
      ozone|aerosol|air quality|air pollution|clean air|weather|meteorolog*|climatolog*|precipitation|rainfall|rain
      drought|flood|flooding|storm|hurricane|cyclone|typhoon|monsoon|tornado|el niño|la niña|ENSO|snow|ice|glacier
      glacial|interglacial|ice sheet|ice shelf|ice core|sea ice|iceberg|permafrost|paleoclimate|palaeoclimate
      heatwave|heat wave|seasonal forecast|heat island|lake effect|the clouds`,
    hints: `emissions`,
  },
  earth: {
    topic: 'any',
    strong: `carbon cycle|carbon sequestration|carbon stock|carbon capture|carbon footprint|arctic|antarctic
      antarctica|greenland|himalaya*|geolog*|geophys*|geochem*|geomorph*|geoscien*|geodynamic*|geodesy|geodetic
      geodiversity|geopark|geospatial|seismic|seismicity|seismolog*|earthquake|volcano|volcanic|volcanism|eruption
      magma|magmatic|lava|tectonic|tectonics|orogen*|craton*|mantle|lithospher*|asthenospher*|subduction|rift|basalt
      granite|sandstone|limestone|dolomite|shale|sediment|sedimentary|sedimentation|stratigraph*|facies|petrograph*
      petrolog*|metamorphic|holocene|pleistocene|pliocene|miocene|eocene|quaternary|cretaceous|jurassic|triassic
      permian|carboniferous|devonian|ordovician|cambrian|paleontolog*|palaeontolog*|paleoecolog*|palynolog*|fossil
      mineral|mineralog*|rock|cave|karst|landslide|erosion|hillslope|hot spring|thermal spring|soil|desert|land use
      land cover|landscape ecology|landscape evolution|remote sensing|earth observation|earth system|earth science
      earth|ecology|ecological|natural hazard|natural disaster|wildfire|bushfire|circular economy
      sustainable development|recycling|microplastic|ecosystem service|marine ecosystem|terrestrial ecosystem
      geohazard|green infrastructure|natural resource|oil spill|life cycle assessment|life cycle analysis|LCA
      decarboni*|net zero`,
    hints: `environmental|sustainability|sustainable|pollution|fault|satellite|lidar|geographic|carbon|isotope|basin
      ecosystem|mountain|waste|bioplastic`,
  },
  chemistry: {
    topic: 'chemistry',
    strong: `molecule|chemi*|chemo-*|electrochem*|photochem*|biochem*|catalyst|catalys*|catalyt*|photocataly*
      electrocataly*|polymer*|copolymer|peptide|protein|proteom*|structural biology|enzyme|enzymatic|kinase|ligand
      inhibitor|drug discovery|drug design|drug delivery|molecular dynamics|molecular docking|cryo-EM|NMR
      mass spectrometry|LC-MS|GC-MS|HPLC|chromatograph*|raman|FTIR|x-ray diffraction|XRD|crystal|crystallograph*
      crystallization|crystal structure|MOF|metal-organic framework|nanoparticle|nanomaterial|nanotube|nanofibre
      nanofiber|nanotechnolog*|nanocomposite|graphene|quantum dot|perovskite|ionic liquid|solvent|solubility
      adsorption|adsorbent|hydrolysis|pyrolysis|distillation|TiO2|oxide|density functional theory|DFT|metabolom*
      metabolite|lipid*|glycan|glycosylation|amino acid|antioxidant|essential oil|pesticide|heavy metal|PFAS
      toxicolog*|ecotoxicolog*|toxicokinetic*|toxicity|QSAR|surfactant|colloid*|emulsion|microemulsion|hydrogel
      flavonoid|alkaloid|rheolog*|viscos*|protein engineering|point depression`,
    hints: `molecular|compound|spectroscopy|spectroscopic|oxidation|reaction|binding|receptor|fluorescence
      fluorescent|luminescence|kinetics|nano*`,
  },
  physics: {
    topic: 'physics',
    strong: `physics|quantum|qubit|particle physics|photon|photonic|photonics|laser|optics|neutrino|solar neutrino
      antineutrino|axion|hadron|boson|higgs|quark|lepton|muon|large hadron collider|LHC|CERN|collider|accelerator
      synchrotron|beamline|neutron|neutron scattering|nuclear physics|beta decay|superconduct*|superfluid
      ferromagnet*|antiferromagnet*|ferroelectric|magnetism|entanglement|condensed matter|thin film
      general relativity|string theory|thermodynamic*|statistical mechanics|plasma physics|tokamak|dielectric
      plasmon*|metamaterial|terahertz|THz|femtosecond|holograph*|scintillat*|TeV|GeV|electronic structure
      interferometr*|wave-particle|flavor mixing|flavour mixing|flavor physics|flavour physics|neutrino flavor
      neutrino flavour|photomultiplier|neutrinoless|double beta|engineer|engineering|renewable energy|renewable*
      solar energy|solar power|solar cell|solar panel|photovoltaic*|wind energy|wind turbine|wind farm|wind power
      wind-driven|turbine|fuel cell|battery|batteries|lithium-ion|energy storage|thermal storage|energy efficiency
      energy consumption|energy security|power plant|power grid|power system|power electronics|smart grid
      electricity|electric vehicle|electronics|semiconductor|transistor|robot*|drone|UAV|autonomous vehicle|vehicle
      automotive|aircraft|aviation|aerospace|aerodynamic*|airfoil|computational fluid dynamics|fluid dynamics
      heat transfer|heat exchanger|heat pump|finite element|manufacturing|additive manufacturing|3D printing
      3D printed|welding|steel|alloy|concrete|cement|corrosion|mechanical properties|civil engineering
      structural engineering|transportation|public transport|traffic|railway|supply chain|nuclear reactor
      nuclear power|nuclear fuel|biofuel|biodiesel|biogas|biomass|fossil fuel|petroleum|natural gas|combustion
      gasification|engine|wireless|antenna|5G|radar|signal processing|kalman filter|microfluidic*|actuator
      hydraulic*|renovation|retrofit*|building energy|energy-efficient|solar heat|solar thermal|concentrated solar
      solar-powered|solar oven|energy star|electric motor|dc motor|stress analysis|penguin decay|penguin diagram`,
    hints: `optical|detector|magnetic|electromagnetic|particle|scattering|radiation|radioactivity|spin|x-ray|nuclear
      spectromet*|plasma|relativistic|acoustic|ultrasonic|electron|atomic|wavelength|hamiltonian|vacuum|energy|fuel
      sensor|electrical|electric|mechanical|circuit|bridge|construction|turbulence|reactor|thermal|heating
      wearable`,
  },
  health: {
    topic: 'health',
    strong: `heart|cardiac|cardio*|blood pressure|hypertension|hypertensive|atherosclerosis|aortic|coronary
      myocardial|thrombosis|stroke|arterial|artery|patient|clinical|clinic|clinician|hospital|medicine|medical
      biomedical|medication|nurse|nursing|physician|general practice|surgery|surgical|surgeon|laparoscop*|cancer
      anticancer|tumor|tumour|oncolog*|carcinoma|adenocarcinoma|sarcoma|myeloma|leukemia|leukaemia|lymphoma|melanoma
      neoplasm|metastasis|metastatic|chemotherapy|radiotherapy|immunotherapy|diabetes|diabetic|insulin|obesity|obese
      overweight|asthma|COPD|lung|pulmonary|respiratory|airway|cystic fibrosis|fibrosis|kidney|renal|nephro*
      glomerulonephritis|liver|hepat*|gastrointestinal|gastric|bowel|colorectal|esophageal|pancreatic|prostate
      prostatic|ovarian|endometrial|endometriosis|cervical cancer|dermat*|psoriasis|eczema|ophthalm*|glaucoma|HIV
      AIDS|tuberculosis|malaria|dengue|zika|ebola|influenza|measles|schistosomiasis|leishmaniasis|COVID-19|covid
      SARS-CoV-2|pandemic|epidemic|outbreak|vaccine|vaccination|immunization|zoonotic|disease|illness|syndrome
      symptom|diagnosis|diagnostic|prognosis|prognostic|controlled trial|clinical trial|public health|global health
      health|healthcare|health care|health technology assessment|HTA|epidemiolog*|mortality|morbidity|pain|migraine
      arthritis|osteoarthritis|rheumatoid|osteoporosis|orthopaedic|orthopedic|dental|dentistry|oral health|pregnancy
      pregnant|maternal|neonatal|newborn|preterm|perinatal|prenatal|postpartum|childbirth|placenta|breastfeeding
      menopause|fertility|infertility|sperm|semen|endocrin*|hormone|thyroid|estrogen|testosterone|cortisol|pediatric
      paediatric|palliative care|primary care|intensive care|aged care|emergency department|prehospital
      rehabilitation|physiotherap*|physical therapy|physical activity|wellbeing|well-being|older adults|elderly
      frailty|caregiver|carer|telehealth|telemedicine|eHealth|mHealth|quality of life|pharmacist|pharmacy
      pharmacolog*|pharmacokinetic*|opioid|smoking|tobacco|substance use|alcohol|sepsis|septic|wound|transplant*
      dialysis|anemia|anaemia|lupus|sickle cell|prosthe*|wheelchair|disability|disabled|assistive technology|athlete
      sport|football|injury|first aid|ice bath|sanitation|hygiene|anatomy|histopatholog*|radiolog*|medical imaging|MRI
      biobank|cochlear implant|hearing loss|otitis|visually impaired|pharmaceutical|pharma|comorbid*
      health economics|health utility|anaesthesia|anesthesia|arthroplasty|knee|lumbar|spine|retinopathy|peritonitis
      neglected tropical disease|clinical course|sars|blood sugar|wound irrigation|nasal irrigation
      stress fracture|strength training|resistance training|interval training|ice hockey|cold water immersion`,
    hints: `therapy|therapeutic|treatment|disorder|care|exercise|bone|birth|infant|ageing|aging|blood|muscle
      vascular|drug|dose|dosing|cost-effectiveness|biomarker|serum|implant`,
  },
  learning: {
    topic: 'learning',
    strong: `language|linguist*|bilingual*|multilingual*|monolingual|vocabulary|grammar|grammatical|syntax|syntactic
      phonolog*|phonetic*|discourse|dialect|sign language|second language|language acquisition|word recognition
      sentence|verb|noun|adjective|pronoun|pronunciation|prosody|prosodic|lexical|lexicon|corpus|corpora|treebank
      translator|etymolog*|lexicograph*|ideophone|hate speech|speech recognition|reading comprehension
      tonal language|lexica|education*|teach|teacher|teaching|pedagog*|undergraduate|school|classroom|curriculum
      curricula|learner|e-learning|elearning|online learning|active learning|collaborative learning|blended learning
      higher education|STEM|STEM education|universities|university student|college student|students|lecture|lecturer
      academics|academia|mentor*|tutor*|kindergarten|preschool|academic achievement|information literacy|literacy
      plagiarism|PhD|doctoral|apprenticeship|library|librarian|open access|open science|open research|scholarly
      scholarly communication|publishing|publisher|preprint|peer review|ORCID|persistent identifier|citation
      bibliometric*|scientometric*|altmetric*|research data management|research data|data management plan
      data sharing|data citation|data publication|data curation|data steward*|data repository|FAIR|FAIR data
      FAIRness|institutional repository|repository|digital preservation|research evaluation|research assessment
      reproducib*|replicability|copyright|monograph|book|theses|dissertation|wikipedia|wikidata|zotero|figshare
      zenodo|openaire|datacite|EOSC|metadata|research infrastructure|dataverse|DOAJ|textbook|open textbook`,
    hints: `speech|semantics|word|translation|student|learning|course|training|skill|career|academic|internship
      publication|journal|open data|researcher`,
  },
  people: {
    topic: 'any',
    strong: `society|societal|sociolog*|women|gender|feminis*|LGBT*|queer|transgender|same-sex|racism|racial|ethnic
      ethnicity|migrant|immigrant|immigration|refugee|diaspora|indigenous|aboriginal|young people|parenting
      parenthood|marriage|poverty|inequality|inequity|social justice|justice|human rights|politics|political
      policymaking|policymaker|government|governance|democracy|democratic|election|voting|voter|european union|legal
      lawyer|crime|criminal|homicide|police|prison|violence|war|peace|corruption|religion|religious|economy|economic
      economics|financ*|tax|taxation|accounting|unemployment|labor market|labour market|employment|employee|worker
      workplace|business|corporate|entrepreneur*|e-commerce|marketing|advertising|consumer|customer|tourism|tourist
      ecotourism|housing|homeless*|urban|city|cities|smart city|neighborhood|neighbourhood|rural|social media
      twitter|facebook|journalism|misinformation|disinformation|fake news|conspiracy|public engagement
      community engagement|community development|community-based|community organization|local community
      citizen science|citizen|stakeholder|demographic|demography|census|volunteer*|humanitarian|stigma
      discrimination|stereotype|forensic|crowdfunding|philanthrop*|slum|subsidies|marginalized|marginalised
      logistics|gendered|childcare|judicial|legislat*|court|investment|investor|stock market|dividend`,
    hints: `social|people|children|child|parent|father|mother|family|families|policy|race|migration|identity|equity
      men|attitudes|conflict|trade|innovation|leadership|inclusion|inclusive|law|communities|community needs|youth
      adolescent|adolescence|teenager`,
  },
  data: {
    topic: 'computers',
    strong: `dataset|data set|database|big data|data science|data mining|data analysis|data processing
      data management|software|open source|research software|scientific software|software engineering
      software library|algorithm|genetic algorithm|machine learning|deep learning|reinforcement learning
      supervised learning|neural network|neural net|convolutional neural network|artificial intelligence|AI
      language model|large language model|LLM|natural language processing|NLP|text mining|topic model
      sentiment analysis|computer vision|image analysis|image processing|object detection|object recognition
      digital twin|computer science|computing|high performance computing|HPC|GPU|exascale|supercomputer|computer
      cyberinfrastructure|science gateway|scientific computing|in-memory computing|scientific application|programming
      programming language|python|matlab|r package|web application|web service|website|web-based|web interface
      search engine|mobile app|smartphone app|internet|cybersecurity|authentication|blockchain|internet of things
      IoT|knowledge graph|graph database|ontology|ontologies|linked data|semantic web|SPARQL|RDF|github|jupyter
      virtual reality|VR|augmented reality|user interface|user experience|human-computer interaction|chatbot|chatgpt
      interoperab*|galaxy platform|galaxy workflow|galaxy project|galaxy community|galaxy training|galaxy server
      galaxy tool|with galaxy|using galaxy|random forest|decision tree|shared memory|bayesian|markov|mathematic*
      theorem|differential equation|statistic*|visualization|visualisation|toolbox|toolkit|data quality|data reuse
      data rescue|data collection|data model|data interface|distributed storage|open infrastructure|cloud computing
      cloud-native|cloud-based|the cloud|memory safety|memory management|memory access|memory consumption|data stream
      federated learning|transfer learning|representation learning|self-supervised learning|privacy|printer`,
    hints: `data|computational|code|digital|automated|numerical|equation|workflow|pipeline|simulation`,
  },
};

/** Grave illness, death and violence. One of these words opens the poster on the Quiet look. */
export const GRAVE_WORDS = `cancer|tumor|tumour|carcinoma|adenocarcinoma|leukemia|leukaemia|lymphoma|melanoma|glioma
  glioblastoma|sarcoma|metastasis|metastases|metastatic|oncolog*|death|dying|mortality|fatal|fatality|suicide|suicidal
  self-harm|homicide|murder|killing|killed|violence|abuse|assault|rape|harassment|bullying|torture|trauma|traumatic
  PTSD|war|wartime|genocide|holocaust|terror*|slavery|racism|conflict-related|refugee|asylum|prison|homeless*|famine
  HIV|AIDS|overdose|opioid|substance use|addiction|stillbirth|miscarriage|palliative|end-of-life|hospice|dementia
  alzheimer|alzheimer's|sepsis|epidemic|pandemic|covid|covid19|COVID|COVID19|ebola|disaster|autopsy|forensic|euthanasia
  depression|depressive|psychosis|schizophrenia|parkinson|parkinson's|parkinsonism|huntington|huntington's|stroke
  sclerosis|palsy|amputation|amputee|septic|heart failure|cardiac arrest|infarction|kidney disease|kidney failure
  renal failure|brain injury|spinal cord injury|burn injury|burn patient|intensive care|critical care|preeclampsia
  epilepsy|epileptic|tuberculosis|malaria|cystic fibrosis|muscular dystrophy|malnutrition|coronavirus|sars|SARS
  chemo|chemotherapy|radiotherapy|hepatitis|cirrhosis|neoplasm|malignan*|head injury|head trauma|concussion|concussive
  motor neuron disease|motor neurone disease|ALS|haemorrhage|hemorrhage|haemorrhagic|hemorrhagic|pregnancy loss
  preterm|premature birth|premature infant|kidney transplant*|renal transplant*|liver transplant*|heart transplant*
  lung transplant*|organ transplant*|stem cell transplant*|bone marrow transplant*|transplant recipient
  transplant patient|sickle cell|meningitis|anorexia|bulimia|eating disorder|aneurysm|comatose|coma patient|delirium
  violent|shooting|gunshot|firearm|grief|bereave*|heart attack|liver failure|organ failure|respiratory failure
  paralysis|posttraumatic|terminal illness|terminally ill|birth defect|drowning|carbon monoxide poisoning
  lead poisoning|drunk driving|self-injury|victim|child neglect|hate crime|slave|enslaved|human trafficking
  sex trafficking|child trafficking|concentration camp|genital mutilation|lynching`;

/** Phrases that only sound grave. */
export const HARMLESS_PHRASES = `war of the worlds|star wars|trade war|dead time|dead zone|death star|tug of war
  abuse of notation|forensic linguistics|disaster recovery|die casting|cell death|shooting star|death valley|visual aid
  master slave|drowning in data|sleep paralysis|analysis paralysis|point depression|point shooting|hearing aid`;
