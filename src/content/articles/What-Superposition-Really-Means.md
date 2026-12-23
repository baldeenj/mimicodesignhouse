---
title: What Superposition Really Means
tag: src/content/categories/quantum-mechanics.json
date: 2026-12-22T16:47:44.419Z
heroImage: /uploads/superposition_hero_v2.png
summary: |-
  I think of the analogy of a tossed coin as a way to explain superposition, which is what inspired the name behind this newsletter. However, while writing this article I realized this analogy is inaccurate. 

  Superposition does not mean a qubit is in a state of 0 and 1 and that it is simply picking one when it is observed. Its state is already well-defined mathematically through amplitude, magnitude and phase.  Quantum computing is fascinating because it works through uncertainty instead of around it.
---

# Introduction

One of the most common ways to describe quantum computing is by saying that a qubit can be "both 0 and 1 at the same time." This description is not wrong, but it is incomplete, and in some ways it is misleading. It suggests a system that has not yet made up its mind, when the reality is something far more precise and mathematically structured. To understand why quantum computing matters, it helps to understand superposition properly: not as a slogan, but as a specific claim about the nature of physical states and the information they carry.

# Amplitudes, Probabilities, and Phase

Superposition does not mean that a qubit is simply two classical states at once. It means that a quantum state can exist as a combination of basis states, each weighted by a number called an amplitude, and that those amplitudes govern how the system behaves when it is measured.

For a single qubit, the two basis states are usually written |0⟩ and |1⟩, which can be read simply as "zero" and "one." A general state of the qubit is a combination of the two:

|ψ⟩ = α|0⟩ + β|1⟩

Here ψ (psi) names the state, and α (alpha) and β (beta) are its amplitudes. The amplitudes are not probabilities, but probabilities come from them. According to the Born rule, one of the foundational rules of quantum mechanics, the probability of finding the qubit in |0⟩ when it is measured is the squared magnitude of α, and the probability of finding it in |1⟩ is the squared magnitude of β. Because one outcome or the other must occur, these two probabilities must sum to one, which imposes the normalization condition |α|² + |β|² = 1. A qubit with equal amplitudes for 0 and 1 will be found in each state half the time; a qubit whose amplitude for 1 is very small will almost always be found at 0.

Unlike probabilities, which are always positive numbers between zero and one, amplitudes can be negative, and more generally they are complex numbers with a magnitude and a phase. Two quantum states can give the same probabilities for 0 and 1 and yet be genuinely different states, distinguished only by the relative phase between their amplitudes. Phase is invisible when measured for a single qubit, but when multiple qubits are in superposition are run through a series of quantum gates, their phases determine whether amplitudes add up or cancel out. When amplitudes leading to the same outcome are added together, those in phase reinforce one another, and those out of phase cancel out. This is interference, and it is the mechanism defines quantum algorithms. For now, the main point is that a superposition is not a list of possibilities with odds attached. It is a structured mathematical object whose internal relationships carry information.

Before observation, the system is not confined to one fixed classical configuration. It holds a structured range of possibilities that unfold according to quantum rules. What matters is that the qubit is not undecided in the casual sense, as though it were waiting to choose between two ordinary options. Its state is already mathematically well-defined and precise, but precise in a form that does not fit comfortably within the categories of classical thought.

Superposition has been demonstrated in a vast range of experiments, from single photons passing through two paths of an interferometer to atoms prepared in combinations of two distinct energy levels. Increasingly larger objects have been placed in superposition, including molecules made of thousands of atoms, and the predictions of quantum theory have held every time. Left undisturbed, such a system remains in superposition — the evidence for that is not that anyone has seen the superposition directly, which is impossible, but that its effects show up unmistakably in the patterns of interference it produces.

# Superposition and Computational Power

Superposition becomes especially striking when more than one qubit is involved. A single classical bit has two possible states, and a register of n bits can be in any one of 2ⁿ states, but only one at a time. A register of n qubits, by contrast, is described by an amplitude for every one of those 2ⁿ basis states simultaneously. Two qubits require four amplitudes, ten qubits require 1,024, and fifty qubits require more than a thousand trillion, so that every added qubit doubles the size of the description. This is how superposition expands computational space. The state of even a modest quantum register is described by more numbers than any classical computer could store explicitly once the register grows to a few hundred qubits. It is also why simulating quantum systems on classical machines becomes difficult very quickly.

This is where the "both 0 and 1" slogan shows its inaccuracy. If a quantum computer holds an amplitude for every possible answer, it is tempting to conclude that it computes every answer at once and then picks the right one, which is not how it works. Measurement returns a single outcome, drawn according to the Born rule, and the rest of the superposition is not available to be read. A quantum computer that simply placed all possible answers in an equal superposition and then measured would return a random answer, which is as good as a guess. The power of quantum computing does not come from holding every answer simultaneously. It comes from the way superposition, interference, and measurement work together to shape what can finally be known. A quantum computer arranges its operations so that the amplitudes of useful outcomes are strengthened and those of unhelpful ones cancel away.

# Conclusion

A quantum computer does not bypass the problem of uncertainty; it works through uncertainty in a disciplined way. It is powerful not because it escapes order, but because it operates within a deeper and less intuitive order than classical machines do. Understanding that distinction — between a system that is vaguely undecided and one that is precisely structured in a way classical language can only approximate — is the first step toward understanding what quantum computing can and cannot do.
