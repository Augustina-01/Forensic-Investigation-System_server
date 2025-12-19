const express = require('express');
const Case = require('../Models/Case');
const { authenticateToken } = require('../Middleware/Auth');

const router = express.Router();

router.use(authenticateToken);

// Analyze threat level based on clues and evidence
router.post('/analyze-threat', async (req, res) => {
  try {
    const { clues, evidence } = req.body;
    
    const highRiskKeywords = ['weapon', 'violence', 'armed', 'murder', 'assault', 'critical', 'breach'];
    const mediumRiskKeywords = ['theft', 'robbery', 'fraud', 'damage'];
    
    let threatScore = 0;
    const allData = [...(clues || []), ...(evidence || [])].join(' ').toLowerCase();
    
    highRiskKeywords.forEach(keyword => {
      if (allData.includes(keyword)) threatScore += 3;
    });
    
    mediumRiskKeywords.forEach(keyword => {
      if (allData.includes(keyword)) threatScore += 1;
    });
    
    let threatLevel;
    if (threatScore >= 6) threatLevel = 'Critical';
    else if (threatScore >= 3) threatLevel = 'High';
    else if (threatScore >= 1) threatLevel = 'Medium';
    else threatLevel = 'Low';
    
    res.json({
      threatLevel,
      threatScore,
      analysis: {
        highRiskMatches: highRiskKeywords.filter(keyword => allData.includes(keyword)),
        mediumRiskMatches: mediumRiskKeywords.filter(keyword => allData.includes(keyword))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Find suspects by similarity
router.get('/suspects-similarity', async (req, res) => {
  try {
    const query = req.user.role === 'public' ? { isPublic: true } : {};
    const cases = await Case.find(query).select('suspect caseNumber title');
    
    const suspectMap = new Map();
    
    cases.forEach(caseItem => {
      const suspectName = caseItem.suspect?.name;
      if (suspectName && suspectName !== 'Unknown') {
        if (!suspectMap.has(suspectName)) {
          suspectMap.set(suspectName, []);
        }
        suspectMap.get(suspectName).push(caseItem);
      }
    });
    
    const suspects = Array.from(suspectMap.entries()).map(([suspect, cases]) => ({
      suspect,
      caseCount: cases.length,
      cases
    }));
    
    res.json({ suspects });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;